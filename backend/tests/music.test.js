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
const timerService = require('../src/realtime/timer');
const musicService = require('../src/realtime/music');
const spotify = require('../src/services/spotify');
const User = require('../src/models/User');
const {
  setupTestDB,
  teardownTestDB,
  clearCollections,
  createRoomAsUser,
  joinRoomAsUser,
} = require('./setup');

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
  const io = app.get('io');
  if (io) await new Promise((resolve) => io.close(resolve));
  await new Promise((resolve) => server.close(resolve));
  await teardownTestDB();
});

afterEach(async () => {
  jest.resetAllMocks();
  await clearCollections();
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

/**
 * Creates a room as a user and connects an authenticated socket.
 */
async function createRoomAndConnect(userPayload) {
  const agent = request.agent(app);
  const signupRes = await agent.post('/auth/signup').send(userPayload);
  const cookie = signupRes.headers['set-cookie'][0];

  const roomRes = await agent.post('/rooms').send({ name: 'Test Room' });
  const roomId = roomRes.body.room._id;
  const roomCode = roomRes.body.room.code;

  const socket = ioClient(`http://localhost:${port}`, {
    extraHeaders: { Cookie: cookie },
    query: { roomId },
    transports: ['websocket'],
  });

  await new Promise((resolve, reject) => {
    socket.on('connect', resolve);
    socket.on('connect_error', reject);
  });

  return { socket, agent, user: signupRes.body.user, roomId, roomCode };
}

/**
 * Signs up a user, joins a room, and connects a socket.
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

async function linkSpotify(userId) {
  const spotifyService = require('../src/services/spotify');
  await User.findByIdAndUpdate(userId, {
    spotifyRefreshToken: spotifyService.encrypt('refresh-token'),
    spotifyAccessToken: spotifyService.encrypt('access-token'),
    spotifyTokenExpiresAt: new Date(Date.now() + 60 * 60 * 1000),
  });
}

describe('GET /rooms/:roomId/music/queue', () => {
  it('requires authentication', async () => {
    const { roomId } = await createRoomAsUser(app, userA);
    const res = await request(app).get(`/rooms/${roomId}/music/queue`);
    expect(res.status).toBe(401);
  });

  it('returns 403 for non-members', async () => {
    const { roomId } = await createRoomAsUser(app, userA);
    const agentB = await signupAgent(userB);

    const res = await agentB.get(`/rooms/${roomId}/music/queue`);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('NOT_A_MEMBER');
  });

  it('returns an empty queue by default', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);
    const res = await agent.get(`/rooms/${roomId}/music/queue`);

    expect(res.status).toBe(200);
    expect(res.body.roomId).toBe(roomId);
    expect(res.body.currentTrack).toBeNull();
    expect(res.body.isPlaying).toBe(false);
    expect(res.body.queue).toEqual([]);
  });
});

describe('POST /rooms/:roomId/music/queue', () => {
  it('requires authentication', async () => {
    const { roomId } = await createRoomAsUser(app, userA);
    const res = await request(app)
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });
    expect(res.status).toBe(401);
  });

  it('returns 403 for non-members', async () => {
    const { roomId } = await createRoomAsUser(app, userA);
    const agentB = await signupAgent(userB);

    const res = await agentB
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });

    expect(res.status).toBe(403);
  });

  it('adds a track to the queue', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);
    const res = await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });

    expect(res.status).toBe(201);
    expect(res.body.message).toBe('Track added to queue');

    const queueRes = await agent.get(`/rooms/${roomId}/music/queue`);
    expect(queueRes.body.currentTrack.trackId).toBe(trackA.trackId);
  });

  it('rejects missing fields', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);
    const res = await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: 'only-id' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('MISSING_FIELDS');
  });

  it('broadcasts music:track_added to all connected clients', async () => {
    const {
      socket: socketA,
      agent,
      roomId,
      roomCode,
    } = await createRoomAndConnect(userA);
    const { socket: socketB } = await joinRoomAndConnect(
      userB,
      roomCode,
      roomId
    );

    const addedPromise = new Promise((resolve) => {
      socketB.on('music:track_added', resolve);
    });

    await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });

    const event = await addedPromise;
    expect(event.currentTrack.trackId).toBe(trackA.trackId);

    forceClose(socketA);
    forceClose(socketB);
  });
});

describe('DELETE /rooms/:roomId/music/queue/:trackId', () => {
  it('removes a track from the queue', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);
    await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });

    const res = await agent.delete(
      `/rooms/${roomId}/music/queue/${trackA.trackId}`
    );

    expect(res.status).toBe(200);
    expect(res.body.currentTrack).toBeNull();
    expect(res.body.queue).toEqual([]);
  });

  it('returns 404 for an unknown track', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);
    const res = await agent.delete(
      `/rooms/${roomId}/music/queue/missing-track`
    );

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('TRACK_NOT_FOUND');
  });

  it('returns 403 for non-members', async () => {
    const { agent: agentA, roomId } = await createRoomAsUser(app, userA);
    await agentA
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });

    const agentB = await signupAgent(userB);
    const res = await agentB.delete(
      `/rooms/${roomId}/music/queue/${trackA.trackId}`
    );

    expect(res.status).toBe(403);
  });

  it('broadcasts music:track_removed to all connected clients', async () => {
    const {
      socket: socketA,
      agent,
      roomId,
      roomCode,
    } = await createRoomAndConnect(userA);
    const { socket: socketB } = await joinRoomAndConnect(
      userB,
      roomCode,
      roomId
    );

    await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });

    const removedPromise = new Promise((resolve) => {
      socketB.on('music:track_removed', resolve);
    });

    await agent.delete(`/rooms/${roomId}/music/queue/${trackA.trackId}`);

    const event = await removedPromise;
    expect(event.currentTrack).toBeNull();

    forceClose(socketA);
    forceClose(socketB);
  });
});

describe('PATCH /rooms/:roomId/music/queue/reorder', () => {
  it('reorders tracks in the queue', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);
    await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });
    await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackB.trackId, uri: trackB.uri });

    const res = await agent
      .patch(`/rooms/${roomId}/music/queue/reorder`)
      .send({ orderedTrackIds: [trackB.trackId, trackA.trackId] });

    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Queue reordered');

    const queueRes = await agent.get(`/rooms/${roomId}/music/queue`);
    expect(queueRes.body.currentTrack.trackId).toBe(trackA.trackId);
    expect(queueRes.body.queue.map((t) => t.trackId)).toEqual([trackB.trackId]);
  });

  it('rejects invalid reorder payloads', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);
    const res = await agent
      .patch(`/rooms/${roomId}/music/queue/reorder`)
      .send({ orderedTrackIds: [] });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_TRACK_IDS');
  });

  it('rejects reorder with unknown track IDs', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);
    await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });

    const res = await agent
      .patch(`/rooms/${roomId}/music/queue/reorder`)
      .send({ orderedTrackIds: ['nonexistent-track'] });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_TRACK_ID');
  });

  it('broadcasts music:queue_updated to all connected clients', async () => {
    const {
      socket: socketA,
      agent,
      roomId,
      roomCode,
    } = await createRoomAndConnect(userA);
    const { socket: socketB } = await joinRoomAndConnect(
      userB,
      roomCode,
      roomId
    );

    await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });
    await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackB.trackId, uri: trackB.uri });

    const reorderedPromise = new Promise((resolve) => {
      socketB.on('music:queue_updated', resolve);
    });

    await agent
      .patch(`/rooms/${roomId}/music/queue/reorder`)
      .send({ orderedTrackIds: [trackB.trackId, trackA.trackId] });

    const event = await reorderedPromise;
    expect(event).toBeDefined();

    forceClose(socketA);
    forceClose(socketB);
  });
});

describe('PATCH /rooms/:roomId/music/playback', () => {
  it('returns 401 when Spotify is not linked', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);
    await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });

    const res = await agent
      .patch(`/rooms/${roomId}/music/playback`)
      .send({ action: 'play' });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('SPOTIFY_NOT_LINKED');
  });

  it('returns 400 when playing with an empty queue', async () => {
    spotify.getValidAccessToken.mockResolvedValue('access-token');

    const agent = request.agent(app);
    const signupRes = await agent.post('/auth/signup').send(userA);
    const roomRes = await agent.post('/rooms').send({ name: 'Test Room' });
    const roomId = roomRes.body.room._id;
    await linkSpotify(signupRes.body.user._id);

    const res = await agent
      .patch(`/rooms/${roomId}/music/playback`)
      .send({ action: 'play' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('QUEUE_EMPTY');
  });

  it('starts playback for a linked account', async () => {
    spotify.getValidAccessToken.mockResolvedValue('access-token');
    spotify.play.mockResolvedValue(undefined);

    const { socket, agent, user, roomId } = await createRoomAndConnect(userA);
    await linkSpotify(user._id);
    await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });

    const res = await agent
      .patch(`/rooms/${roomId}/music/playback`)
      .send({ action: 'play' });

    expect(res.status).toBe(200);
    expect(res.body.isPlaying).toBe(true);
    expect(res.body.currentTrack.trackId).toBe(trackA.trackId);
    expect(spotify.play).toHaveBeenCalledWith('access-token', [trackA.uri]);

    forceClose(socket);
  });

  it('pauses playback', async () => {
    spotify.getValidAccessToken.mockResolvedValue('access-token');
    spotify.play.mockResolvedValue(undefined);
    spotify.pause.mockResolvedValue(undefined);

    const { socket, agent, user, roomId } = await createRoomAndConnect(userA);
    await linkSpotify(user._id);
    await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });
    await agent
      .patch(`/rooms/${roomId}/music/playback`)
      .send({ action: 'play' });

    const res = await agent
      .patch(`/rooms/${roomId}/music/playback`)
      .send({ action: 'pause' });

    expect(res.status).toBe(200);
    expect(res.body.isPlaying).toBe(false);
    expect(spotify.pause).toHaveBeenCalled();

    forceClose(socket);
  });

  it('skips to the next track', async () => {
    spotify.getValidAccessToken.mockResolvedValue('access-token');
    spotify.play.mockResolvedValue(undefined);
    spotify.pause.mockResolvedValue(undefined);

    const { socket, agent, user, roomId } = await createRoomAndConnect(userA);
    await linkSpotify(user._id);
    await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });
    await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackB.trackId, uri: trackB.uri });
    await agent
      .patch(`/rooms/${roomId}/music/playback`)
      .send({ action: 'play' });

    const res = await agent
      .patch(`/rooms/${roomId}/music/playback`)
      .send({ action: 'skip' });

    expect(res.status).toBe(200);
    expect(res.body.currentTrack.trackId).toBe(trackB.trackId);
    expect(spotify.play).toHaveBeenLastCalledWith('access-token', [trackB.uri]);

    forceClose(socket);
  });

  it('pauses when skipping past the last track', async () => {
    spotify.getValidAccessToken.mockResolvedValue('access-token');
    spotify.play.mockResolvedValue(undefined);
    spotify.pause.mockResolvedValue(undefined);

    const { socket, agent, user, roomId } = await createRoomAndConnect(userA);
    await linkSpotify(user._id);
    await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });
    await agent
      .patch(`/rooms/${roomId}/music/playback`)
      .send({ action: 'play' });

    const res = await agent
      .patch(`/rooms/${roomId}/music/playback`)
      .send({ action: 'skip' });

    expect(res.status).toBe(200);
    expect(res.body.isPlaying).toBe(false);
    expect(spotify.pause).toHaveBeenCalled();

    forceClose(socket);
  });

  it('rejects invalid playback actions', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);
    const res = await agent
      .patch(`/rooms/${roomId}/music/playback`)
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

    const { socket, agent, user, roomId } = await createRoomAndConnect(userA);
    await linkSpotify(user._id);
    await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });

    const res = await agent
      .patch(`/rooms/${roomId}/music/playback`)
      .send({ action: 'play' });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('SPOTIFY_PREMIUM_REQUIRED');

    forceClose(socket);
  });

  it('maps Spotify no device errors to 404', async () => {
    spotify.getValidAccessToken.mockResolvedValue('access-token');
    spotify.play.mockRejectedValue(
      Object.assign(new Error('No active Spotify device'), {
        code: 'SPOTIFY_NO_DEVICE',
      })
    );

    const { socket, agent, user, roomId } = await createRoomAndConnect(userA);
    await linkSpotify(user._id);
    await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });

    const res = await agent
      .patch(`/rooms/${roomId}/music/playback`)
      .send({ action: 'play' });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('SPOTIFY_NO_DEVICE');

    forceClose(socket);
  });

  it('broadcasts music:playback_updated to all connected clients', async () => {
    spotify.getValidAccessToken.mockResolvedValue('access-token');
    spotify.play.mockResolvedValue(undefined);

    const {
      socket: socketA,
      agent,
      user,
      roomId,
      roomCode,
    } = await createRoomAndConnect(userA);
    const { socket: socketB } = await joinRoomAndConnect(
      userB,
      roomCode,
      roomId
    );

    await linkSpotify(user._id);
    await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });

    const playbackPromise = new Promise((resolve) => {
      socketB.on('music:playback_updated', resolve);
    });

    await agent
      .patch(`/rooms/${roomId}/music/playback`)
      .send({ action: 'play' });

    const event = await playbackPromise;
    expect(event.isPlaying).toBe(true);
    expect(event.currentTrack.trackId).toBe(trackA.trackId);

    forceClose(socketA);
    forceClose(socketB);
  });

  it('returns 403 for non-members', async () => {
    const { roomId } = await createRoomAsUser(app, userA);
    const agentB = await signupAgent(userB);

    const res = await agentB
      .patch(`/rooms/${roomId}/music/playback`)
      .send({ action: 'play' });

    expect(res.status).toBe(403);
  });
});

describe('Cross-room music isolation', () => {
  it('keeps queue state and broadcasts isolated between rooms', async () => {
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

    let leakedAdd = null;
    socketTwo.on('music:track_added', (payload) => {
      leakedAdd = payload;
    });

    await agentA
      .post(`/rooms/${roomOne}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });

    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(leakedAdd).toBeNull();

    const queueOne = await agentA.get(`/rooms/${roomOne}/music/queue`);
    const queueTwo = await agentB.get(`/rooms/${roomTwo}/music/queue`);

    expect(queueOne.body.currentTrack.trackId).toBe(trackA.trackId);
    expect(queueTwo.body.currentTrack).toBeNull();
    expect(queueTwo.body.queue).toEqual([]);

    forceClose(socketOne);
    forceClose(socketTwo);
  });
});
