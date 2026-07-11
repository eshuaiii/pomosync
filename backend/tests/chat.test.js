const request = require('supertest');
const { createApp } = require('../src/app');
const {
  setupTestDB,
  teardownTestDB,
  clearCollections,
  createRoomAsUser,
  joinRoomAsUser,
} = require('./setup');

let app;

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
  ({ app } = createApp(uri));
});

afterAll(async () => {
  await teardownTestDB();
});

afterEach(async () => {
  await clearCollections();
});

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
});
