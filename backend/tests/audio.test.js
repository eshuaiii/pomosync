const request = require('supertest');
const { createApp } = require('../src/app');
const { MVP_ROOM_ID } = require('../src/realtime/room');
const { setupTestDB, teardownTestDB, clearCollections } = require('./setup');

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
  password: 'password123',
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

async function signupAgent() {
  const agent = request.agent(app);
  await agent.post('/auth/signup').send(userA);
  return agent;
}

describe('GET /audio/token', () => {
  it('requires authentication', async () => {
    const res = await request(app).get('/audio/token');
    expect(res.status).toBe(401);
  });

  it('returns 500 when LiveKit is not configured', async () => {
    delete process.env.LIVEKIT_API_KEY;
    delete process.env.LIVEKIT_API_SECRET;

    const agent = await signupAgent();
    const res = await agent.get('/audio/token');

    expect(res.status).toBe(500);
    expect(res.body.error.code).toBe('LIVEKIT_NOT_CONFIGURED');
  });

  it('returns a LiveKit token when configured', async () => {
    process.env.LIVEKIT_API_KEY = 'test-api-key';
    process.env.LIVEKIT_API_SECRET = 'test-api-secret';
    process.env.LIVEKIT_URL = 'wss://test.livekit.cloud';

    const agent = await signupAgent();
    const res = await agent.get('/audio/token');

    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
    expect(typeof res.body.token).toBe('string');
    expect(res.body.roomId).toBe(MVP_ROOM_ID);
    expect(res.body.livekitUrl).toBe('wss://test.livekit.cloud');
  });
});
