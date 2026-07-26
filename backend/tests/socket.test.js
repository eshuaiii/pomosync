const request = require('supertest');
const { io: ioClient } = require('socket.io-client');
const { createApp, startServer } = require('../src/app');
const timerService = require('../src/realtime/timer');
const musicService = require('../src/realtime/music');
const {
  setupTestDB,
  teardownTestDB,
  clearCollections,
  createRoomAsUser,
} = require('./setup');

let app, sessionMiddleware, server, port;

const userA = {
  username: 'aco',
  name: 'Alison Co',
  email: 'aco@example.com',
  password: 'Password123!',
};

const userB = {
  username: 'eshuai',
  name: 'Eric Shuai',
  email: 'eshuai@example.com',
  password: 'Password456!',
};

beforeAll(async () => {
  const uri = await setupTestDB();
  ({ app, sessionMiddleware } = createApp(uri));
  server = await startServer(app, sessionMiddleware, 0);
  port = server.address().port;
});

afterAll(async () => {
  const io = app.get('io');
  if (io) await new Promise((resolve) => io.close(resolve));
  await new Promise((resolve) => server.close(resolve));
  await teardownTestDB();
});

afterEach(async () => {
  await clearCollections();
});

function forceClose(socket) {
  socket.io.engine.close();
}

/**
 * Signs up a user, creates a room, and connects an authenticated socket.
 * Returns socket, agent, user, and roomId.
 */
async function createRoomAndConnect(userPayload) {
  const agent = request.agent(app);
  const signupRes = await agent.post('/auth/signup').send(userPayload);
  const cookie = signupRes.headers['set-cookie'][0];

  const roomRes = await agent.post('/rooms').send({ name: 'Test Room' });
  const roomId = roomRes.body.room._id;

  const socket = ioClient(`http://localhost:${port}`, {
    extraHeaders: { Cookie: cookie },
    query: { roomId },
    transports: ['websocket'],
  });

  await new Promise((resolve, reject) => {
    socket.on('connect', resolve);
    socket.on('connect_error', reject);
  });

  return { socket, agent, user: signupRes.body.user, roomId };
}

/**
 * Signs up a user, joins an existing room via code, and connects a socket.
 */
async function joinRoomAndConnect(userPayload, roomCode, roomId) {
  const agent = request.agent(app);
  const signupRes = await agent.post('/auth/signup').send(userPayload);
  const cookie = signupRes.headers['set-cookie'][0];

  await agent.post('/rooms/join').send({ code: roomCode });

  const socket = ioClient(`http://localhost:${port}`, {
    extraHeaders: { Cookie: cookie },
    query: { roomId },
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
    const { roomId } = await createRoomAsUser(app, userA);

    const socket = ioClient(`http://localhost:${port}`, {
      query: { roomId },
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

  it('rejects connections without roomId', async () => {
    const agent = request.agent(app);
    const signupRes = await agent.post('/auth/signup').send(userA);
    const cookie = signupRes.headers['set-cookie'][0];

    const socket = ioClient(`http://localhost:${port}`, {
      extraHeaders: { Cookie: cookie },
      transports: ['websocket'],
      // no roomId in query
    });

    const error = await new Promise((resolve) => {
      socket.on('connect_error', resolve);
      socket.on('connect', () => resolve(null));
    });

    expect(error.message).toBe('ROOM_REQUIRED');
    forceClose(socket);
  });

  it('rejects connections from non-members', async () => {
    const { roomId } = await createRoomAsUser(app, userA);

    // userB signs up but does not join the room
    const agentB = request.agent(app);
    const signupB = await agentB.post('/auth/signup').send(userB);
    const cookieB = signupB.headers['set-cookie'][0];

    const socket = ioClient(`http://localhost:${port}`, {
      extraHeaders: { Cookie: cookieB },
      query: { roomId },
      transports: ['websocket'],
    });

    const error = await new Promise((resolve) => {
      socket.on('connect_error', resolve);
      socket.on('connect', () => resolve(null));
    });

    expect(error.message).toBe('NOT_A_MEMBER');
    forceClose(socket);
  });

  it('accepts connections with a valid session and sends room:participants', async () => {
    const { socket } = await createRoomAndConnect(userA);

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
    const {
      socket: socketA,
      agent: agentA,
      roomId,
    } = await createRoomAndConnect(userA);

    const roomRes = await agentA.get(`/rooms/${roomId}`);
    const code = roomRes.body.room.code;

    const joinedPromise = new Promise((resolve) => {
      socketA.on('user:joined', resolve);
    });

    const { socket: socketB } = await joinRoomAndConnect(userB, code, roomId);

    const joinedEvent = await joinedPromise;
    expect(joinedEvent.username).toBe(userB.username);

    forceClose(socketA);
    forceClose(socketB);
  });

  it('broadcasts user:left when a user disconnects', async () => {
    const {
      socket: socketA,
      agent: agentA,
      roomId,
    } = await createRoomAndConnect(userA);

    const roomRes = await agentA.get(`/rooms/${roomId}`);
    const code = roomRes.body.room.code;

    const { socket: socketB, user: userBData } = await joinRoomAndConnect(
      userB,
      code,
      roomId
    );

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
  it('broadcasts task:created to all connected sockets', async () => {
    const {
      socket: socketA,
      agent,
      roomId,
    } = await createRoomAndConnect(userA);
    const agentA = agent;

    const roomRes = await agentA.get(`/rooms/${roomId}`);
    const code = roomRes.body.room.code;

    const { socket: socketB } = await joinRoomAndConnect(userB, code, roomId);

    const createdPromise = new Promise((resolve) => {
      socketB.on('task:created', resolve);
    });

    await agentA
      .post(`/rooms/${roomId}/tasks`)
      .send({ title: 'Finish backend' });

    const event = await createdPromise;
    expect(event.title).toBe('Finish backend');

    forceClose(socketA);
    forceClose(socketB);
  });

  it('broadcasts task:updated when a task is modified', async () => {
    const {
      socket: socketA,
      agent: agentA,
      roomId,
    } = await createRoomAndConnect(userA);

    const roomRes = await agentA.get(`/rooms/${roomId}`);
    const code = roomRes.body.room.code;

    const { socket: socketB } = await joinRoomAndConnect(userB, code, roomId);

    const createRes = await agentA
      .post(`/rooms/${roomId}/tasks`)
      .send({ title: 'Finish backend' });
    const taskId = createRes.body.task._id;

    const updatedPromise = new Promise((resolve) => {
      socketB.on('task:updated', resolve);
    });

    await agentA
      .patch(`/rooms/${roomId}/tasks/${taskId}`)
      .send({ status: 'completed' });

    const event = await updatedPromise;
    expect(event.status).toBe('completed');

    forceClose(socketA);
    forceClose(socketB);
  });

  it('broadcasts task:deleted when a task is removed', async () => {
    const {
      socket: socketA,
      agent: agentA,
      roomId,
    } = await createRoomAndConnect(userA);

    const roomRes = await agentA.get(`/rooms/${roomId}`);
    const code = roomRes.body.room.code;

    const { socket: socketB } = await joinRoomAndConnect(userB, code, roomId);

    const createRes = await agentA
      .post(`/rooms/${roomId}/tasks`)
      .send({ title: 'Finish backend' });
    const taskId = createRes.body.task._id;

    const deletedPromise = new Promise((resolve) => {
      socketB.on('task:deleted', resolve);
    });

    await agentA.delete(`/rooms/${roomId}/tasks/${taskId}`);

    const event = await deletedPromise;
    expect(event.taskId).toBe(taskId);

    forceClose(socketA);
    forceClose(socketB);
  });
});

describe('GET /rooms/:roomId/tasks with active presence', () => {
  it('returns connected users with their tasks including empty states', async () => {
    const {
      socket: socketA,
      agent: agentA,
      roomId,
    } = await createRoomAndConnect(userA);

    const roomRes = await agentA.get(`/rooms/${roomId}`);
    const code = roomRes.body.room.code;

    const { socket: socketB } = await joinRoomAndConnect(userB, code, roomId);

    await agentA
      .post(`/rooms/${roomId}/tasks`)
      .send({ title: 'Finish backend' });

    const res = await agentA.get(`/rooms/${roomId}/tasks`);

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

  it('does not leak another room tasks into the presence GET payload', async () => {
    // Honest isolation assertion — expected to fail until Task.find({}) is
    // filtered by roomId in backend/src/routes/tasks.js.
    const agent = request.agent(app);
    const signupRes = await agent.post('/auth/signup').send(userA);
    const cookie = signupRes.headers['set-cookie'][0];

    const roomOneRes = await agent.post('/rooms').send({ name: 'Room One' });
    const roomOne = roomOneRes.body.room._id;
    const roomTwoRes = await agent.post('/rooms').send({ name: 'Room Two' });
    const roomTwo = roomTwoRes.body.room._id;

    await agent
      .post(`/rooms/${roomOne}/tasks`)
      .send({ title: 'Secret room one' });
    await agent
      .post(`/rooms/${roomTwo}/tasks`)
      .send({ title: 'Visible room two' });

    const socketTwo = ioClient(`http://localhost:${port}`, {
      extraHeaders: { Cookie: cookie },
      query: { roomId: roomTwo },
      transports: ['websocket'],
    });
    await new Promise((resolve, reject) => {
      socketTwo.on('connect', resolve);
      socketTwo.on('connect_error', reject);
    });

    const res = await agent.get(`/rooms/${roomTwo}/tasks`);
    expect(res.status).toBe(200);
    expect(res.body.users).toHaveLength(1);

    const titles = res.body.users[0].tasks.map((t) => t.title);
    expect(titles).toEqual(['Visible room two']);
    expect(titles).not.toContain('Secret room one');

    forceClose(socketTwo);
  });
});

describe('Cross-room socket isolation', () => {
  it('does not broadcast task:created to a different room', async () => {
    const {
      socket: socketOne,
      agent: agentA,
      roomId: roomOne,
    } = await createRoomAndConnect(userA);

    const {
      socket: socketTwo,
      agent: agentB,
      roomId: roomTwo,
    } = await createRoomAndConnect(userB);

    let leaked = null;
    socketTwo.on('task:created', (payload) => {
      leaked = payload;
    });

    await agentA
      .post(`/rooms/${roomOne}/tasks`)
      .send({ title: 'Stay in room one' });

    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(leaked).toBeNull();

    forceClose(socketOne);
    forceClose(socketTwo);
  });

  it('keeps presence events scoped to the room', async () => {
    const {
      socket: socketOne,
      agent: agentA,
      roomId: roomOne,
    } = await createRoomAndConnect(userA);

    const roomRes = await agentA.get(`/rooms/${roomOne}`);
    const code = roomRes.body.room.code;

    const {
      socket: socketOther,
    } = await createRoomAndConnect(userB);

    let leakedJoin = null;
    socketOther.on('user:joined', (payload) => {
      leakedJoin = payload;
    });

    const userC = {
      username: 'hzhou',
      name: 'Helen Zhou',
      email: 'hzhou@example.com',
      password: 'Password789!',
    };
    const { socket: socketC } = await joinRoomAndConnect(
      userC,
      code,
      roomOne
    );

    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(leakedJoin).toBeNull();

    forceClose(socketOne);
    forceClose(socketOther);
    forceClose(socketC);
  });
});
