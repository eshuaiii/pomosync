const request = require('supertest');
const { createApp, startServer } = require('../src/app');
const {
  setupTestDB,
  teardownTestDB,
  clearCollections,
  createRoomAsUser,
} = require('./setup');
const User = require('../src/models/User');
const Task = require('../src/models/Task');
const StudySession = require('../src/models/StudySession');

let app, sessionMiddleware, server;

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

describe('GET /leaderboard', () => {
  it('rejects unauthenticated requests', async () => {
    const res = await request(app).get('/leaderboard');
    expect(res.status).toBe(401);
  });

  it('ranks users by hours studied, descending', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);

    const agentB = request.agent(app);
    await agentB.post('/auth/signup').send(userB);

    const alison = await User.findOne({ username: 'aco' });
    const eric = await User.findOne({ username: 'eshuai' });

    // Eric studies more hours than Alison.
    await StudySession.create({
      userId: alison._id,
      roomId,
      durationSeconds: 3600, // 1h
    });
    await StudySession.create({
      userId: eric._id,
      roomId,
      durationSeconds: 7200, // 2h
    });

    await Task.create({
      userId: alison._id,
      roomId,
      title: 'Done task',
      status: 'completed',
    });

    const res = await agent.get('/leaderboard');
    expect(res.status).toBe(200);
    expect(res.body.leaderboard).toHaveLength(2);

    const [first, second] = res.body.leaderboard;
    expect(first.username).toBe('eshuai');
    expect(first.rank).toBe(1);
    expect(first.hoursStudied).toBe(2);
    expect(first.pomodoroSessions).toBe(0);

    expect(second.username).toBe('aco');
    expect(second.rank).toBe(2);
    expect(second.hoursStudied).toBe(1);
    expect(second.tasksCompleted).toBe(1);
    expect(second.points).toBe(1);
  });

  it('includes users with no study activity, stubbing their stats', async () => {
    const { agent } = await createRoomAsUser(app, userA);

    const res = await agent.get('/leaderboard');
    expect(res.status).toBe(200);
    expect(res.body.leaderboard).toHaveLength(1);

    const entry = res.body.leaderboard[0];
    expect(entry.hoursStudied).toBe(0);
    expect(entry.totalSeconds).toBe(0);
    expect(entry.tasksCompleted).toBe(0);
    expect(entry.pomodoroSessions).toBe(0);
    expect(entry.points).toBe(0);
  });
});
