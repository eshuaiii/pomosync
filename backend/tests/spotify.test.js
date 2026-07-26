jest.mock('../src/services/spotify', () => {
  const actual = jest.requireActual('../src/services/spotify');
  return {
    ...actual,
    buildAuthUrl: jest.fn(() => 'https://accounts.spotify.com/authorize?mock=1'),
    getValidAccessToken: jest.fn(),
    searchTracks: jest.fn(),
    refreshAccessToken: jest.fn(),
    exchangeCode: jest.fn(),
  };
});

const request = require('supertest');
const { createApp } = require('../src/app');
const spotify = require('../src/services/spotify');
const User = require('../src/models/User');
const { setupTestDB, teardownTestDB, clearCollections } = require('./setup');

let app;

const SPOTIFY_TOKEN_KEY =
  '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

const originalSpotifyEnv = {
  clientId: process.env.SPOTIFY_CLIENT_ID,
  clientSecret: process.env.SPOTIFY_CLIENT_SECRET,
  redirectUri: process.env.SPOTIFY_REDIRECT_URI,
  tokenKey: process.env.SPOTIFY_TOKEN_KEY,
};

const userA = {
  username: 'aco',
  name: 'Alison Co',
  email: 'aco@example.com',
  password: 'Password123!',
};

beforeAll(async () => {
  process.env.SPOTIFY_CLIENT_ID = 'test-client-id';
  process.env.SPOTIFY_CLIENT_SECRET = 'test-client-secret';
  process.env.SPOTIFY_REDIRECT_URI = 'http://127.0.0.1:3000/spotify/callback';
  process.env.SPOTIFY_TOKEN_KEY = SPOTIFY_TOKEN_KEY;

  const uri = await setupTestDB();
  ({ app } = createApp(uri));
});

afterAll(async () => {
  process.env.SPOTIFY_CLIENT_ID = originalSpotifyEnv.clientId;
  process.env.SPOTIFY_CLIENT_SECRET = originalSpotifyEnv.clientSecret;
  process.env.SPOTIFY_REDIRECT_URI = originalSpotifyEnv.redirectUri;
  process.env.SPOTIFY_TOKEN_KEY = originalSpotifyEnv.tokenKey;
  await teardownTestDB();
});

afterEach(async () => {
  jest.clearAllMocks();
  await clearCollections();
});

beforeEach(() => {
  spotify.buildAuthUrl.mockReturnValue('https://accounts.spotify.com/authorize?mock=1');
});

async function signupAgent() {
  const agent = request.agent(app);
  const res = await agent.post('/auth/signup').send(userA);
  return { agent, user: res.body.user };
}

async function linkSpotify(userId) {
  await User.findByIdAndUpdate(userId, {
    spotifyRefreshToken: spotify.encrypt('refresh-token'),
    spotifyAccessToken: spotify.encrypt('access-token'),
    spotifyTokenExpiresAt: new Date(Date.now() + 60 * 60 * 1000),
  });
}

describe('GET /spotify/login', () => {
  it('requires authentication', async () => {
    const res = await request(app).get('/spotify/login');
    expect(res.status).toBe(401);
  });

  it('returns 500 when Spotify is not configured', async () => {
    delete process.env.SPOTIFY_CLIENT_ID;

    const { agent } = await signupAgent();
    const res = await agent.get('/spotify/login');

    expect(res.status).toBe(500);
    expect(res.body.error.code).toBe('SPOTIFY_NOT_CONFIGURED');

    process.env.SPOTIFY_CLIENT_ID = 'test-client-id';
  });

  it('returns a redirect URL when configured', async () => {
    const { agent } = await signupAgent();
    const res = await agent.get('/spotify/login');

    expect(res.status).toBe(200);
    expect(res.body.redirectUrl).toBe('https://accounts.spotify.com/authorize?mock=1');
    expect(spotify.buildAuthUrl).toHaveBeenCalled();
  });
});

describe('GET /spotify/search', () => {
  it('requires authentication', async () => {
    const res = await request(app).get('/spotify/search?q=test');
    expect(res.status).toBe(401);
  });

  it('rejects an empty query', async () => {
    const { agent } = await signupAgent();
    const res = await agent.get('/spotify/search?q=');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('MISSING_QUERY');
  });

  it('returns 401 when Spotify is not linked', async () => {
    spotify.getValidAccessToken.mockRejectedValue(
      Object.assign(new Error('Spotify account not linked'), {
        code: 'SPOTIFY_NOT_LINKED',
      })
    );

    const { agent } = await signupAgent();
    const res = await agent.get('/spotify/search?q=lofi');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('SPOTIFY_NOT_LINKED');
  });

  it('returns search results for a linked account', async () => {
    const mockResults = [
      {
        trackId: 'track-1',
        title: 'Study Beats',
        artist: 'Artist',
        albumImage: null,
        durationMs: 180000,
        uri: 'spotify:track:track-1',
      },
    ];

    spotify.getValidAccessToken.mockResolvedValue('access-token');
    spotify.searchTracks.mockResolvedValue(mockResults);

    const { agent, user } = await signupAgent();
    await linkSpotify(user._id);

    const res = await agent.get('/spotify/search?q=study');

    expect(res.status).toBe(200);
    expect(res.body.query).toBe('study');
    expect(res.body.results).toEqual(mockResults);
  });
});

describe('POST /spotify/refresh', () => {
  it('returns 401 when Spotify is not linked', async () => {
    const { agent } = await signupAgent();
    const res = await agent.post('/spotify/refresh');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('SPOTIFY_NOT_LINKED');
  });

  it('refreshes the access token for a linked account', async () => {
    spotify.refreshAccessToken.mockResolvedValue({
      accessToken: 'new-access-token',
      expiresIn: 3600,
    });

    const { agent, user } = await signupAgent();
    await linkSpotify(user._id);

    const res = await agent.post('/spotify/refresh');

    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBe('new-access-token');
    expect(res.body.expiresIn).toBe(3600);
  });
});
