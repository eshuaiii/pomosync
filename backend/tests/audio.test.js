const request = require('supertest');
const { createApp } = require('../src/app');
const {
  setupTestDB,
  teardownTestDB,
  clearCollections,
  createRoomAsUser,
} = require('./setup');

let app;

const originalLivekit = {
  key: process.env.LIVEKIT_API_KEY,
  secret: process.env.LIVEKIT_API_SECRET,
  url: process.env.LIVEKIT_URL,
};

const userA = {
  username: 'aco',
  name: 'Alison Co',
  email: 'aco@example.com',
  password: 'Password123!',
};

beforeAll(async () => {
  const uri = await setupTestDB();
  ({ app } = createApp(uri));
});

afterAll(async () => {
  process.env.LIVEKIT_API_KEY = originalLivekit.key;
  process.env.LIVEKIT_API_SECRET = originalLivekit.secret;
  process.env.LIVEKIT_URL = originalLivekit.url;
  await teardownTestDB();
});

afterEach(async () => {
  await clearCollections();
});

describe('GET /rooms/:roomId/audio/token', () => {
  it('requires authentication', async () => {
    const res = await request(app).get('/rooms/fakeid/audio/token');
    expect(res.status).toBe(401);
  });

  it('returns 403 for non-members', async () => {
    process.env.LIVEKIT_API_KEY = 'test-api-key';
    process.env.LIVEKIT_API_SECRET = 'test-api-secret';

    // Create room as userA
    const { roomId } = await createRoomAsUser(app, userA);

    // userB tries to get token without joining
    const agentB = request.agent(app);
    await agentB.post('/auth/signup').send({
      username: 'eshuai',
      name: 'Eric Shuai',
      email: 'eshuai@example.com',
      password: 'Password456!',
    });

    const res = await agentB.get(`/rooms/${roomId}/audio/token`);
    expect(res.status).toBe(403);
  });

  it('returns 500 when LiveKit is not configured', async () => {
    delete process.env.LIVEKIT_API_KEY;
    delete process.env.LIVEKIT_API_SECRET;

    const { agent, roomId } = await createRoomAsUser(app, userA);
    const res = await agent.get(`/rooms/${roomId}/audio/token`);

    expect(res.status).toBe(500);
    expect(res.body.error.code).toBe('LIVEKIT_NOT_CONFIGURED');
  });

  it('returns a LiveKit token when configured', async () => {
    process.env.LIVEKIT_API_KEY = 'test-api-key';
    process.env.LIVEKIT_API_SECRET = 'test-api-secret';
    process.env.LIVEKIT_URL = 'wss://test.livekit.cloud';

    const { agent, roomId } = await createRoomAsUser(app, userA);
    const res = await agent.get(`/rooms/${roomId}/audio/token`);

    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
    expect(typeof res.body.token).toBe('string');
    expect(res.body.roomId).toBe(roomId);
    expect(res.body.livekitUrl).toBe('wss://test.livekit.cloud');
  });
});
