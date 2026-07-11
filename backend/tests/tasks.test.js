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

describe('POST /rooms/:roomId/tasks', () => {
  it('rejects unauthenticated requests', async () => {
    const res = await request(app)
      .post('/rooms/fakeid/tasks')
      .send({ title: 'Test task' });
    expect(res.status).toBe(401);
  });

  it('rejects non-members', async () => {
    const { roomId } = await createRoomAsUser(app, userA);

    const agentB = request.agent(app);
    await agentB.post('/auth/signup').send(userB);

    const res = await agentB
      .post(`/rooms/${roomId}/tasks`)
      .send({ title: 'Test task' });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('NOT_A_MEMBER');
  });

  it('creates a task for the authenticated user', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);

    const res = await agent
      .post(`/rooms/${roomId}/tasks`)
      .send({ title: 'Finish backend' });

    expect(res.status).toBe(201);
    expect(res.body.task.title).toBe('Finish backend');
    expect(res.body.task.status).toBe('todo');
    expect(res.body.task.priority).toBe('medium');
    expect(res.body.task.roomId).toBe(roomId);
  });

  it('rejects empty title', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);

    const res = await agent
      .post(`/rooms/${roomId}/tasks`)
      .send({ title: '   ' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('MISSING_TITLE');
  });

  it('accepts optional description and priority', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);

    const res = await agent.post(`/rooms/${roomId}/tasks`).send({
      title: 'Review PR',
      description: 'Check the auth changes',
      priority: 'high',
    });

    expect(res.status).toBe(201);
    expect(res.body.task.description).toBe('Check the auth changes');
    expect(res.body.task.priority).toBe('high');
  });
});

describe('GET /rooms/:roomId/tasks', () => {
  it('rejects unauthenticated requests', async () => {
    const res = await request(app).get('/rooms/fakeid/tasks');
    expect(res.status).toBe(401);
  });

  it('returns empty users array when no one is connected via socket', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);
    await agent
      .post(`/rooms/${roomId}/tasks`)
      .send({ title: 'Finish backend' });

    const res = await agent.get(`/rooms/${roomId}/tasks`);
    expect(res.status).toBe(200);
    expect(res.body.users).toEqual([]);
  });

  it('scopes created tasks to their own roomId on POST', async () => {
    const { agent, roomId: roomOne } = await createRoomAsUser(app, userA);
    const roomTwoRes = await agent.post('/rooms').send({ name: 'Room Two' });
    const roomTwo = roomTwoRes.body.room._id;

    const t1 = await agent
      .post(`/rooms/${roomOne}/tasks`)
      .send({ title: 'Room one task' });
    const t2 = await agent
      .post(`/rooms/${roomTwo}/tasks`)
      .send({ title: 'Room two task' });

    expect(t1.body.task.roomId).toBe(roomOne);
    expect(t2.body.task.roomId).toBe(roomTwo);
  });

  it('does not include another room tasks in GET presence payload', async () => {
    // Honest isolation assertion: GET /rooms/:roomId/tasks must filter by roomId.
    // Currently fails because tasks.js uses Task.find({}) with no room filter.
    const agent = request.agent(app);
    const signup = await agent.post('/auth/signup').send(userA);
    const cookie = signup.headers['set-cookie'][0];

    const roomOneRes = await agent.post('/rooms').send({ name: 'Room One' });
    const roomOne = roomOneRes.body.room._id;
    const roomTwoRes = await agent.post('/rooms').send({ name: 'Room Two' });
    const roomTwo = roomTwoRes.body.room._id;

    await agent
      .post(`/rooms/${roomOne}/tasks`)
      .send({ title: 'Only in room one' });
    await agent
      .post(`/rooms/${roomTwo}/tasks`)
      .send({ title: 'Only in room two' });

    const socket = ioClient(`http://localhost:${port}`, {
      extraHeaders: { Cookie: cookie },
      query: { roomId: roomTwo },
      transports: ['websocket'],
    });
    await new Promise((resolve, reject) => {
      socket.on('connect', resolve);
      socket.on('connect_error', reject);
    });

    const res = await agent.get(`/rooms/${roomTwo}/tasks`);
    expect(res.status).toBe(200);
    expect(res.body.users).toHaveLength(1);

    const titles = res.body.users[0].tasks.map((t) => t.title);
    expect(titles).toEqual(['Only in room two']);
    expect(titles).not.toContain('Only in room one');

    forceClose(socket);
  });
});

describe('PATCH /rooms/:roomId/tasks/:taskId', () => {
  it('allows a user to update their own task', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);
    const createRes = await agent
      .post(`/rooms/${roomId}/tasks`)
      .send({ title: 'Finish backend' });
    const taskId = createRes.body.task._id;

    const res = await agent
      .patch(`/rooms/${roomId}/tasks/${taskId}`)
      .send({ status: 'completed' });

    expect(res.status).toBe(200);
    expect(res.body.task.status).toBe('completed');
  });

  it('returns 404 for a nonexistent task', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);

    const fakeId = '64b000000000000000000000';
    const res = await agent
      .patch(`/rooms/${roomId}/tasks/${fakeId}`)
      .send({ status: 'completed' });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('TASK_NOT_FOUND');
  });

  it("returns 403 when updating another user's task", async () => {
    const { agent: agentA, roomId } = await createRoomAsUser(app, userA);
    const roomRes = await agentA.get(`/rooms/${roomId}`);
    const code = roomRes.body.room.code;

    const createRes = await agentA
      .post(`/rooms/${roomId}/tasks`)
      .send({ title: 'Finish backend' });
    const taskId = createRes.body.task._id;

    const agentB = await joinRoomAsUser(app, userB, code);
    const res = await agentB
      .patch(`/rooms/${roomId}/tasks/${taskId}`)
      .send({ status: 'completed' });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });
});

describe('DELETE /rooms/:roomId/tasks/:taskId', () => {
  it('allows a user to delete their own task', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);
    const createRes = await agent
      .post(`/rooms/${roomId}/tasks`)
      .send({ title: 'Finish backend' });
    const taskId = createRes.body.task._id;

    const res = await agent.delete(`/rooms/${roomId}/tasks/${taskId}`);
    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Task deleted successfully');
  });

  it("returns 403 when deleting another user's task", async () => {
    const { agent: agentA, roomId } = await createRoomAsUser(app, userA);
    const roomRes = await agentA.get(`/rooms/${roomId}`);
    const code = roomRes.body.room.code;

    const createRes = await agentA
      .post(`/rooms/${roomId}/tasks`)
      .send({ title: 'Finish backend' });
    const taskId = createRes.body.task._id;

    const agentB = await joinRoomAsUser(app, userB, code);
    const res = await agentB.delete(`/rooms/${roomId}/tasks/${taskId}`);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('returns 404 for a nonexistent task', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);

    const fakeId = '64b000000000000000000000';
    const res = await agent.delete(`/rooms/${roomId}/tasks/${fakeId}`);
    expect(res.status).toBe(404);
  });
});
