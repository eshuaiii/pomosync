jest.mock('../src/services/spotify', () => {
  const actual = jest.requireActual('../src/services/spotify');
  return {
    ...actual,
    getValidAccessToken: jest.fn(),
    searchTracks: jest.fn(),
    play: jest.fn(),
    pause: jest.fn(),
  };
});

const request = require('supertest');
const { io: ioClient } = require('socket.io-client');
const { createApp, startServer } = require('../src/app');
const Room = require('../src/models/Room');
const timerService = require('../src/realtime/timer');
const musicService = require('../src/realtime/music');
const spotify = require('../src/services/spotify');
const User = require('../src/models/User');
const { MVP_ROOM_ID } = require('../src/realtime/room');
const { setupTestDB, teardownTestDB, clearCollections } = require('./setup');

let app, sessionMiddleware, server, port;

const SPOTIFY_TOKEN_KEY =
  '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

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

const trackA = {
  trackId: 'track-a',
  uri: 'spotify:track:track-a',
  title: 'Track A',
  artist: 'Artist A',
};

const trackB = {
  trackId: 'track-b',
  uri: 'spotify:track:track-b',
  title: 'Track B',
  artist: 'Artist B',
};

beforeAll(async () => {
  process.env.SPOTIFY_TOKEN_KEY = SPOTIFY_TOKEN_KEY;

  const uri = await setupTestDB();
  ({ app, sessionMiddleware } = createApp(uri));
  server = await startServer(app, sessionMiddleware, 0);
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
  jest.resetAllMocks();
  timerService.stopTickLoop();
  await clearCollections();
  await Room.ensureDefault();
  await timerService.reload();
  await musicService.reload();
});

beforeEach(() => {
  spotify.getValidAccessToken.mockRejectedValue(
    Object.assign(new Error('Spotify account not linked'), {
      code: 'SPOTIFY_NOT_LINKED',
    })
  );
});

function forceClose(socket) {
  socket.io.engine.close();
}

async function signupAgent(userPayload) {
  const agent = request.agent(app);
  await agent.post('/auth/signup').send(userPayload);
  return agent;
}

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

async function linkSpotify(userId) {
  const spotifyService = require('../src/services/spotify');
  await User.findByIdAndUpdate(userId, {
    spotifyRefreshToken: spotifyService.encrypt('refresh-token'),
    spotifyAccessToken: spotifyService.encrypt('access-token'),
    spotifyTokenExpiresAt: new Date(Date.now() + 60 * 60 * 1000),
  });
}

describe('GET /rooms/:roomId/music/queue', () => {
  it('returns an empty queue by default', async () => {
    const agent = await signupAgent(userA);
    const res = await agent.get(`/rooms/${MVP_ROOM_ID}/music/queue`);

    expect(res.status).toBe(200);
    expect(res.body.roomId).toBe(MVP_ROOM_ID);
    expect(res.body.currentTrack).toBeNull();
    expect(res.body.isPlaying).toBe(false);
    expect(res.body.queue).toEqual([]);
  });

  it('requires authentication', async () => {
    const res = await request(app).get(`/rooms/${MVP_ROOM_ID}/music/queue`);
    expect(res.status).toBe(401);
  });
});

describe('POST /rooms/:roomId/music/queue', () => {
  it('adds a track to the queue', async () => {
    const agent = await signupAgent(userA);
    const res = await agent
      .post(`/rooms/${MVP_ROOM_ID}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });

    expect(res.status).toBe(201);
    expect(res.body.message).toBe('Track added to queue');

    const queueRes = await agent.get(`/rooms/${MVP_ROOM_ID}/music/queue`);
    expect(queueRes.body.currentTrack.trackId).toBe(trackA.trackId);
  });

  it('rejects missing fields', async () => {
    const agent = await signupAgent(userA);
    const res = await agent.post(`/rooms/${MVP_ROOM_ID}/music/queue`).send({ trackId: 'only-id' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('MISSING_FIELDS');
  });

  it('broadcasts music:track_added to connected clients', async () => {
    const { socket: socketA, agent } = await connectAuthenticatedSocket(userA);
    const { socket: socketB } = await connectAuthenticatedSocket(userB);

    const addedPromise = new Promise((resolve) => {
      socketB.on('music:track_added', resolve);
    });

    await agent
      .post(`/rooms/${MVP_ROOM_ID}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });

    const event = await addedPromise;
    expect(event.currentTrack.trackId).toBe(trackA.trackId);

    forceClose(socketA);
    forceClose(socketB);
  });
});

describe('DELETE /rooms/:roomId/music/queue/:trackId', () => {
  it('removes a track from the queue', async () => {
    const agent = await signupAgent(userA);
    await agent
      .post(`/rooms/${MVP_ROOM_ID}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });

    const res = await agent.delete(`/rooms/${MVP_ROOM_ID}/music/queue/${trackA.trackId}`);

    expect(res.status).toBe(200);
    expect(res.body.currentTrack).toBeNull();
    expect(res.body.queue).toEqual([]);
  });

  it('returns 404 for an unknown track', async () => {
    const agent = await signupAgent(userA);
    const res = await agent.delete(`/rooms/${MVP_ROOM_ID}/music/queue/missing-track`);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('TRACK_NOT_FOUND');
  });
});

describe('PATCH /rooms/:roomId/music/queue/reorder', () => {
  it('reorders tracks in the queue', async () => {
    const agent = await signupAgent(userA);
    await agent
      .post(`/rooms/${MVP_ROOM_ID}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });
    await agent
      .post(`/rooms/${MVP_ROOM_ID}/music/queue`)
      .send({ trackId: trackB.trackId, uri: trackB.uri });

    const res = await agent
      .patch(`/rooms/${MVP_ROOM_ID}/music/queue/reorder`)
      .send({ orderedTrackIds: [trackB.trackId, trackA.trackId] });

    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Queue reordered');

    const queueRes = await agent.get(`/rooms/${MVP_ROOM_ID}/music/queue`);
    expect(queueRes.body.currentTrack.trackId).toBe(trackA.trackId);
    expect(queueRes.body.queue.map((t) => t.trackId)).toEqual([trackB.trackId]);
  });

  it('rejects invalid reorder payloads', async () => {
    const agent = await signupAgent(userA);
    const res = await agent
      .patch(`/rooms/${MVP_ROOM_ID}/music/queue/reorder`)
      .send({ orderedTrackIds: [] });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_TRACK_ID');
  });
});

describe('PATCH /rooms/:roomId/music/playback', () => {
  it('returns 401 when Spotify is not linked', async () => {
    const agent = await signupAgent(userA);
    await agent
      .post(`/rooms/${MVP_ROOM_ID}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });

    const res = await agent
      .patch(`/rooms/${MVP_ROOM_ID}/music/playback`)
      .send({ action: 'play' });

    expect(res.status).toBe(401);
  });

  it('returns 400 when playing with an empty queue', async () => {
    spotify.getValidAccessToken.mockResolvedValue('access-token');

    const agent = request.agent(app);
    const signupRes = await agent.post('/auth/signup').send(userA);
    await linkSpotify(signupRes.body.user._id);

    const res = await agent
      .patch(`/rooms/${MVP_ROOM_ID}/music/playback`)
      .send({ action: 'play' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('QUEUE_EMPTY');
  });

  it('starts playback for a linked account', async () => {
    spotify.getValidAccessToken.mockResolvedValue('access-token');
    spotify.play.mockResolvedValue(undefined);

    const { agent, user } = await connectAuthenticatedSocket(userA);
    await linkSpotify(user._id);
    await agent
      .post(`/rooms/${MVP_ROOM_ID}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });

    const res = await agent
      .patch(`/rooms/${MVP_ROOM_ID}/music/playback`)
      .send({ action: 'play' });

    expect(res.status).toBe(200);
    expect(res.body.isPlaying).toBe(true);
    expect(res.body.currentTrack.trackId).toBe(trackA.trackId);
    expect(spotify.play).toHaveBeenCalledWith('access-token', [trackA.uri]);
  });

  it('pauses playback', async () => {
    spotify.getValidAccessToken.mockResolvedValue('access-token');
    spotify.play.mockResolvedValue(undefined);
    spotify.pause.mockResolvedValue(undefined);

    const { agent, user } = await connectAuthenticatedSocket(userA);
    await linkSpotify(user._id);
    await agent
      .post(`/rooms/${MVP_ROOM_ID}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });
    await agent.patch(`/rooms/${MVP_ROOM_ID}/music/playback`).send({ action: 'play' });

    const res = await agent
      .patch(`/rooms/${MVP_ROOM_ID}/music/playback`)
      .send({ action: 'pause' });

    expect(res.status).toBe(200);
    expect(res.body.isPlaying).toBe(false);
    expect(spotify.pause).toHaveBeenCalled();
  });

  it('rejects invalid playback actions', async () => {
    const agent = await signupAgent(userA);
    const res = await agent
      .patch(`/rooms/${MVP_ROOM_ID}/music/playback`)
      .send({ action: 'rewind' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_ACTION');
  });

  it('maps Spotify Premium errors to 403', async () => {
    spotify.getValidAccessToken.mockResolvedValue('access-token');
    spotify.play.mockRejectedValue(
      Object.assign(new Error('Spotify Premium required'), {
        code: 'SPOTIFY_PREMIUM_REQUIRED',
      })
    );

    const { agent, user } = await connectAuthenticatedSocket(userA);
    await linkSpotify(user._id);
    await agent
      .post(`/rooms/${MVP_ROOM_ID}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });

    const res = await agent
      .patch(`/rooms/${MVP_ROOM_ID}/music/playback`)
      .send({ action: 'play' });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('SPOTIFY_PREMIUM_REQUIRED');
  });
});
