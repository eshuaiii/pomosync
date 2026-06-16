const request = require('supertest');
const { io: ioClient } = require('socket.io-client');
const { createApp, startServer } = require('../src/app');
const Room = require('../src/models/Room');
const timerService = require('../src/realtime/timer');
const { setupTestDB, teardownTestDB, clearCollections } = require('./setup');

let app, sessionMiddleware, server, port;

const userA = {
  username: 'aco',
  name: 'Alison Co',
  email: 'aco@example.com',
  password: 'password123',
};

const userB = {
  username: 'eshuai',
  name: 'Eric Shuai',
  email: 'eshuai@example.com',
  password: 'password456',
};

beforeAll(async () => {
  const uri = await setupTestDB();
  ({ app, sessionMiddleware } = createApp(uri));
  server = await startServer(app, sessionMiddleware, 0); // port 0 = random free port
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
  await clearCollections();
  await Room.ensureDefault();
  await timerService.reload();
});

function forceClose(socket) {
  socket.io.engine.close();
}

/**
 * Helper: signs up a user via Supertest, extracts the session cookie,
 * and connects a socket.io-client using that cookie.
 */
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

describe('Socket.IO connection', () => {
  it('rejects connections without a valid session', async () => {
    const socket = ioClient(`http://localhost:${port}`, {
      transports: ['websocket'],
    });

    const error = await new Promise((resolve) => {
      socket.on('connect_error', resolve);
      socket.on('connect', () => resolve(null));
    });

    expect(error).not.toBeNull();
    expect(error.message).toBe('UNAUTHENTICATED');
    forceClose(socket);
  });

  it('accepts connections with a valid session and sends room:participants', async () => {
    const { socket } = await connectAuthenticatedSocket(userA);

    const participantsEvent = await new Promise((resolve) => {
      socket.on('room:participants', resolve);
    });

    expect(participantsEvent.participants).toHaveLength(1);
    expect(participantsEvent.participants[0].username).toBe(userA.username);

    forceClose(socket);
  });
});

describe('Presence broadcasts', () => {
  it('broadcasts user:joined when a second user connects', async () => {
    const { socket: socketA } = await connectAuthenticatedSocket(userA);

    const joinedPromise = new Promise((resolve) => {
      socketA.on('user:joined', resolve);
    });

    const { socket: socketB } = await connectAuthenticatedSocket(userB);

    const joinedEvent = await joinedPromise;
    expect(joinedEvent.username).toBe(userB.username);

    forceClose(socketA);
    forceClose(socketB);
  });

  it('broadcasts user:left when a user disconnects', async () => {
    const { socket: socketA } = await connectAuthenticatedSocket(userA);
    const { socket: socketB, user: userBData } =
      await connectAuthenticatedSocket(userB);

    const leftPromise = new Promise((resolve) => {
      socketA.on('user:left', resolve);
    });

    forceClose(socketB);

    const leftEvent = await leftPromise;
    expect(leftEvent.userId).toBe(userBData._id);

    forceClose(socketA);
  });
});

describe('Task broadcasts', () => {
  it('broadcasts task:created to all connected sockets when a task is made', async () => {
    const { socket: socketA, agent } = await connectAuthenticatedSocket(userA);
    const { socket: socketB } = await connectAuthenticatedSocket(userB);

    const createdPromise = new Promise((resolve) => {
      socketB.on('task:created', resolve);
    });

    await agent.post('/tasks').send({ title: 'Finish backend' });

    const event = await createdPromise;
    expect(event.title).toBe('Finish backend');

    forceClose(socketA);
    forceClose(socketB);
  });

  it('broadcasts task:updated when a task is modified', async () => {
    const { socket: socketA, agent } = await connectAuthenticatedSocket(userA);
    const { socket: socketB } = await connectAuthenticatedSocket(userB);

    const createRes = await agent
      .post('/tasks')
      .send({ title: 'Finish backend' });
    const taskId = createRes.body.task._id;

    const updatedPromise = new Promise((resolve) => {
      socketB.on('task:updated', resolve);
    });

    await agent.patch(`/tasks/${taskId}`).send({ status: 'completed' });

    const event = await updatedPromise;
    expect(event.status).toBe('completed');

    forceClose(socketA);
    forceClose(socketB);
  });

  it('broadcasts task:deleted when a task is removed', async () => {
    const { socket: socketA, agent } = await connectAuthenticatedSocket(userA);
    const { socket: socketB } = await connectAuthenticatedSocket(userB);

    const createRes = await agent
      .post('/tasks')
      .send({ title: 'Finish backend' });
    const taskId = createRes.body.task._id;

    const deletedPromise = new Promise((resolve) => {
      socketB.on('task:deleted', resolve);
    });

    await agent.delete(`/tasks/${taskId}`);

    const event = await deletedPromise;
    expect(event.taskId).toBe(taskId);

    forceClose(socketA);
    forceClose(socketB);
  });
});

describe('GET /tasks with active presence', () => {
  it('returns connected users with their tasks, including empty states', async () => {
    const { socket: socketA, agent: agentA } =
      await connectAuthenticatedSocket(userA);
    const { socket: socketB, agent: agentB } =
      await connectAuthenticatedSocket(userB);

    await agentA.post('/tasks').send({ title: 'Finish backend' });
    // userB creates no tasks - should still appear with empty tasks array

    const res = await agentA.get('/tasks');

    expect(res.status).toBe(200);
    expect(res.body.users).toHaveLength(2);

    const userBEntry = res.body.users.find(
      (u) => u.username === userB.username
    );
    expect(userBEntry.tasks).toEqual([]);

    const userAEntry = res.body.users.find(
      (u) => u.username === userA.username
    );
    expect(userAEntry.tasks).toHaveLength(1);

    forceClose(socketA);
    forceClose(socketB);
  });
});
