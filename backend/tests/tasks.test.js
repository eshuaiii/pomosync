const request = require('supertest');
const { createApp } = require('../src/app');
const { setupTestDB, teardownTestDB, clearCollections } = require('./setup');

let app;

const userA = {
  username: 'aco',
  name: 'Alison Co',
  email: 'aco@example.com',
  password: 'password123'
};

const userB = {
  username: 'eshuai',
  name: 'Eric Shuai',
  email: 'eshuai@example.com',
  password: 'password456'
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

describe('POST /tasks', () => {
  it('rejects unauthenticated requests', async () => {
    const res = await request(app).post('/tasks').send({ title: 'Test task' });
    expect(res.status).toBe(401);
  });

  it('creates a task for the authenticated user', async () => {
    const agent = request.agent(app);
    await agent.post('/auth/signup').send(userA);

    const res = await agent.post('/tasks').send({ title: 'Finish backend' });

    expect(res.status).toBe(201);
    expect(res.body.task.title).toBe('Finish backend');
    expect(res.body.task.status).toBe('todo');
    expect(res.body.task.priority).toBe('medium');
  });

  it('rejects empty title', async () => {
    const agent = request.agent(app);
    await agent.post('/auth/signup').send(userA);

    const res = await agent.post('/tasks').send({ title: '   ' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('MISSING_TITLE');
  });

  it('accepts optional description and priority', async () => {
    const agent = request.agent(app);
    await agent.post('/auth/signup').send(userA);

    const res = await agent.post('/tasks').send({
      title: 'Review PR',
      description: 'Check the auth changes',
      priority: 'high'
    });

    expect(res.status).toBe(201);
    expect(res.body.task.description).toBe('Check the auth changes');
    expect(res.body.task.priority).toBe('high');
  });
});

describe('GET /tasks', () => {
  it('rejects unauthenticated requests', async () => {
    const res = await request(app).get('/tasks');
    expect(res.status).toBe(401);
  });

  it('returns empty users array when no one is connected via socket', async () => {
    const agent = request.agent(app);
    await agent.post('/auth/signup').send(userA);
    await agent.post('/tasks').send({ title: 'Finish backend' });

    // No socket connection established in this test, so presence is empty
    const res = await agent.get('/tasks');
    expect(res.status).toBe(200);
    expect(res.body.users).toEqual([]);
  });
});

describe('PATCH /tasks/:taskId', () => {
  it('allows a user to update their own task', async () => {
    const agent = request.agent(app);
    await agent.post('/auth/signup').send(userA);
    const createRes = await agent.post('/tasks').send({ title: 'Finish backend' });
    const taskId = createRes.body.task._id;

    const res = await agent.patch(`/tasks/${taskId}`).send({ status: 'completed' });

    expect(res.status).toBe(200);
    expect(res.body.task.status).toBe('completed');
  });

  it('returns 404 for a nonexistent task', async () => {
    const agent = request.agent(app);
    await agent.post('/auth/signup').send(userA);

    const fakeId = '64b000000000000000000000';
    const res = await agent.patch(`/tasks/${fakeId}`).send({ status: 'completed' });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('TASK_NOT_FOUND');
  });

  it('returns 403 when updating another user\'s task', async () => {
    const agentA = request.agent(app);
    await agentA.post('/auth/signup').send(userA);
    const createRes = await agentA.post('/tasks').send({ title: 'Finish backend' });
    const taskId = createRes.body.task._id;

    const agentB = request.agent(app);
    await agentB.post('/auth/signup').send(userB);

    const res = await agentB.patch(`/tasks/${taskId}`).send({ status: 'completed' });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });
});

describe('DELETE /tasks/:taskId', () => {
  it('allows a user to delete their own task', async () => {
    const agent = request.agent(app);
    await agent.post('/auth/signup').send(userA);
    const createRes = await agent.post('/tasks').send({ title: 'Finish backend' });
    const taskId = createRes.body.task._id;

    const res = await agent.delete(`/tasks/${taskId}`);

    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Task deleted successfully');
  });

  it('returns 403 when deleting another user\'s task', async () => {
    const agentA = request.agent(app);
    await agentA.post('/auth/signup').send(userA);
    const createRes = await agentA.post('/tasks').send({ title: 'Finish backend' });
    const taskId = createRes.body.task._id;

    const agentB = request.agent(app);
    await agentB.post('/auth/signup').send(userB);

    const res = await agentB.delete(`/tasks/${taskId}`);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('returns 404 for a nonexistent task', async () => {
    const agent = request.agent(app);
    await agent.post('/auth/signup').send(userA);

    const fakeId = '64b000000000000000000000';
    const res = await agent.delete(`/tasks/${fakeId}`);

    expect(res.status).toBe(404);
  });
});