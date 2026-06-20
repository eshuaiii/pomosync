const request = require('supertest');
const { io: ioClient } = require('socket.io-client');
const { createApp, startServer } = require('../src/app');
const Room = require('../src/models/Room');
const timerService = require('../src/realtime/timer');
const { MVP_ROOM_ID } = require('../src/realtime/room');
const { setupTestDB, teardownTestDB, clearCollections } = require('./setup');

let app, sessionMiddleware, server, port;

const userA = {
  username: 'hzhou',
  name: 'Helen Zhou',
  email: 'hzhou@example.com',
  password: 'ubc123',
};

beforeAll(async () => {
  const uri = await setupTestDB();
  ({ app, sessionMiddleware } = createApp(uri));
  server = await startServer(app, sessionMiddleware, 0);
  port = server.address().port;
});

afterAll(async () => {
  timerService.stopTickLoop();
  const io = app.get('io');
  if (io) {
    await new Promise((resolve) => io.close(resolve));
  }
  await new Promise((resolve) => server.close(resolve));
  await teardownTestDB();
});

afterEach(async () => {
  timerService.stopTickLoop();
  await clearCollections();
  await Room.ensureDefault();
  await timerService.reload();
});

function forceClose(socket) {
  socket.io.engine.close();
}

async function signupAgent(userPayload) {
  const agent = request.agent(app);
  await agent.post('/auth/signup').send(userPayload);
  return agent;
}

async function connectAuthenticatedSocket(userPayload) {
  const agent = request.agent(app);
  const signupRes = await agent.post('/auth/signup').send(userPayload);
  const cookie = signupRes.headers['set-cookie'][0];

  const socket = ioClient(`http://localhost:${port}`, {
    extraHeaders: { Cookie: cookie },
    transports: ['websocket'],
  });

  await new Promise((resolve, reject) => {
    socket.on('connect', resolve);
    socket.on('connect_error', reject);
  });

  return { socket, agent, user: signupRes.body.user };
}

describe('GET /rooms', () => {
  it('returns the default study room', async () => {
    const agent = await signupAgent(userA);
    const res = await agent.get('/rooms');

    expect(res.status).toBe(200);
    expect(res.body.rooms).toHaveLength(1);
    expect(res.body.rooms[0]).toMatchObject({
      roomId: MVP_ROOM_ID,
      name: 'Study Room',
      isActive: true,
      participantCount: 0,
    });
  });

  it('requires authentication', async () => {
    const res = await request(app).get('/rooms');
    expect(res.status).toBe(401);
  });

  it('reflects the number of connected participants', async () => {
    const { socket, agent } = await connectAuthenticatedSocket(userA);
    const res = await agent.get('/rooms');

    expect(res.status).toBe(200);
    expect(res.body.rooms[0].participantCount).toBe(1);

    forceClose(socket);
  });
});

describe('GET /rooms/:roomId', () => {
  it('returns room details with timer state and no participants', async () => {
    const agent = await signupAgent(userA);
    const res = await agent.get(`/rooms/${MVP_ROOM_ID}`);

    expect(res.status).toBe(200);
    expect(res.body.roomId).toBe(MVP_ROOM_ID);
    expect(res.body.name).toBe('Study Room');
    expect(res.body.isActive).toBe(true);
    expect(res.body.participants).toEqual([]);
    expect(res.body.timerState).toMatchObject({
      mode: 'focus',
      isRunning: false,
    });
  });

  it('includes connected participants', async () => {
    const { socket, agent, user } = await connectAuthenticatedSocket(userA);
    const res = await agent.get(`/rooms/${MVP_ROOM_ID}`);

    expect(res.status).toBe(200);
    expect(res.body.participants).toHaveLength(1);
    expect(res.body.participants[0]).toMatchObject({
      userId: user._id,
      name: userA.name,
      username: userA.username,
    });

    forceClose(socket);
  });

  it('returns 404 for unknown rooms', async () => {
    const agent = await signupAgent(userA);
    const res = await agent.get('/rooms/other-room');

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('ROOM_NOT_FOUND');
  });
});
