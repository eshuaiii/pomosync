const request = require('supertest');
const { io: ioClient } = require('socket.io-client');
const { createApp, startServer } = require('../src/app');
const {
  setupTestDB,
  teardownTestDB,
  clearCollections,
  createRoomAsUser,
  joinRoomAsUser,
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

async function connectSocket(agentSignupCookie, roomId) {
  const socket = ioClient(`http://localhost:${port}`, {
    extraHeaders: { Cookie: agentSignupCookie },
    query: { roomId },
    transports: ['websocket'],
  });
  await new Promise((resolve, reject) => {
    socket.on('connect', resolve);
    socket.on('connect_error', reject);
  });
  return socket;
}

describe('POST /rooms/:roomId/messages', () => {
  it('rejects unauthenticated requests', async () => {
    const res = await request(app)
      .post('/rooms/fakeid/messages')
      .send({ body: 'hello' });
    expect(res.status).toBe(401);
  });

  it('rejects non-members', async () => {
    const { roomId } = await createRoomAsUser(app, userA);

    const agentB = request.agent(app);
    await agentB.post('/auth/signup').send(userB);

    const res = await agentB
      .post(`/rooms/${roomId}/messages`)
      .send({ body: 'let me in' });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('NOT_A_MEMBER');
  });

  it('creates a message for the authenticated member', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);

    const res = await agent
      .post(`/rooms/${roomId}/messages`)
      .send({ body: 'hello everyone' });

    expect(res.status).toBe(201);
    expect(res.body.message.body).toBe('hello everyone');
    expect(res.body.message.roomId).toBe(roomId);
    expect(res.body.message.messageId).toBeDefined();
    expect(res.body.message.createdAt).toBeDefined();
    expect(res.body.message.user.username).toBe(userA.username);
    expect(res.body.message.user.name).toBe(userA.name);
  });

  it('trims whitespace from the body', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);

    const res = await agent
      .post(`/rooms/${roomId}/messages`)
      .send({ body: '  spaced out  ' });

    expect(res.status).toBe(201);
    expect(res.body.message.body).toBe('spaced out');
  });

  it('rejects an empty body', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);

    const res = await agent
      .post(`/rooms/${roomId}/messages`)
      .send({ body: '   ' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('MISSING_BODY');
  });

  it('rejects a missing body', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);

    const res = await agent.post(`/rooms/${roomId}/messages`).send({});

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('MISSING_BODY');
  });

  it('rejects a body that is too long', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);

    const res = await agent
      .post(`/rooms/${roomId}/messages`)
      .send({ body: 'x'.repeat(2001) });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('MESSAGE_TOO_LONG');
  });
});

describe('GET /rooms/:roomId/messages', () => {
  it('rejects unauthenticated requests', async () => {
    const res = await request(app).get('/rooms/fakeid/messages');
    expect(res.status).toBe(401);
  });

  it('rejects non-members', async () => {
    const { roomId } = await createRoomAsUser(app, userA);

    const agentB = request.agent(app);
    await agentB.post('/auth/signup').send(userB);

    const res = await agentB.get(`/rooms/${roomId}/messages`);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('NOT_A_MEMBER');
  });

  it('returns an empty history by default', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);

    const res = await agent.get(`/rooms/${roomId}/messages`);
    expect(res.status).toBe(200);
    expect(res.body.messages).toEqual([]);
  });

  it('returns messages in chronological order', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);
    await agent.post(`/rooms/${roomId}/messages`).send({ body: 'first' });
    await agent.post(`/rooms/${roomId}/messages`).send({ body: 'second' });

    const res = await agent.get(`/rooms/${roomId}/messages`);
    expect(res.status).toBe(200);
    expect(res.body.messages.map((m) => m.body)).toEqual(['first', 'second']);
  });

  it('lets members see each other messages', async () => {
    const { agent: agentA, roomId } = await createRoomAsUser(app, userA);
    const roomRes = await agentA.get(`/rooms/${roomId}`);
    const code = roomRes.body.room.code;

    const agentB = await joinRoomAsUser(app, userB, code);

    await agentA.post(`/rooms/${roomId}/messages`).send({ body: 'hi from A' });
    await agentB.post(`/rooms/${roomId}/messages`).send({ body: 'hi from B' });

    const res = await agentB.get(`/rooms/${roomId}/messages`);
    expect(res.status).toBe(200);
    expect(res.body.messages.map((m) => m.body)).toEqual([
      'hi from A',
      'hi from B',
    ]);
    expect(res.body.messages[0].user.username).toBe(userA.username);
    expect(res.body.messages[1].user.username).toBe(userB.username);
  });

  it('scopes messages to their own room', async () => {
    const { agent: agentA, roomId: roomOne } = await createRoomAsUser(
      app,
      userA
    );
    await agentA.post(`/rooms/${roomOne}/messages`).send({ body: 'room one' });

    const roomTwoRes = await agentA.post('/rooms').send({ name: 'Second Room' });
    const roomTwo = roomTwoRes.body.room._id;

    const res = await agentA.get(`/rooms/${roomTwo}/messages`);
    expect(res.status).toBe(200);
    expect(res.body.messages).toEqual([]);
  });

  it('caps history at the most recent 50 messages', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);

    for (let i = 1; i <= 55; i++) {
      const res = await agent
        .post(`/rooms/${roomId}/messages`)
        .send({ body: `msg-${i}` });
      expect(res.status).toBe(201);
    }

    const res = await agent.get(`/rooms/${roomId}/messages`);
    expect(res.status).toBe(200);
    expect(res.body.messages).toHaveLength(50);
    expect(res.body.messages[0].body).toBe('msg-6');
    expect(res.body.messages[49].body).toBe('msg-55');
  });
});

describe('chat:message socket broadcasts', () => {
  it('broadcasts chat:message to members in the same room', async () => {
    const agentA = request.agent(app);
    const signupA = await agentA.post('/auth/signup').send(userA);
    const cookieA = signupA.headers['set-cookie'][0];
    const roomRes = await agentA.post('/rooms').send({ name: 'Chat Room' });
    const roomId = roomRes.body.room._id;
    const code = roomRes.body.room.code;

    const agentB = request.agent(app);
    const signupB = await agentB.post('/auth/signup').send(userB);
    const cookieB = signupB.headers['set-cookie'][0];
    await agentB.post('/rooms/join').send({ code });

    const socketB = await connectSocket(cookieB, roomId);

    const messagePromise = new Promise((resolve) => {
      socketB.on('chat:message', resolve);
    });

    await agentA
      .post(`/rooms/${roomId}/messages`)
      .send({ body: 'hello sockets' });

    const event = await messagePromise;
    expect(event.body).toBe('hello sockets');
    expect(event.roomId).toBe(roomId);
    expect(event.user.username).toBe(userA.username);

    forceClose(socketB);
  });

  it('does not deliver chat:message to sockets in a different room', async () => {
    const agentA = request.agent(app);
    const signupA = await agentA.post('/auth/signup').send(userA);
    const cookieA = signupA.headers['set-cookie'][0];
    const roomOneRes = await agentA.post('/rooms').send({ name: 'Room One' });
    const roomOne = roomOneRes.body.room._id;

    const agentB = request.agent(app);
    const signupB = await agentB.post('/auth/signup').send(userB);
    const cookieB = signupB.headers['set-cookie'][0];
    const roomTwoRes = await agentB.post('/rooms').send({ name: 'Room Two' });
    const roomTwo = roomTwoRes.body.room._id;

    const socketB = await connectSocket(cookieB, roomTwo);

    let leaked = null;
    socketB.on('chat:message', (payload) => {
      leaked = payload;
    });

    await agentA
      .post(`/rooms/${roomOne}/messages`)
      .send({ body: 'should stay in room one' });

    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(leaked).toBeNull();

    forceClose(socketB);
  });
});
