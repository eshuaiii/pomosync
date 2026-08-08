jest.mock('../src/services/spotify', () => {
  const actual = jest.requireActual('../src/services/spotify');
  return {
    ...actual,
    getValidAccessToken: jest.fn(),
    searchTracks: jest.fn(),
    getTrack: jest.fn(),
    getPlaylistFull: jest.fn(),
    play: jest.fn(),
    pause: jest.fn(),
  };
});

const request = require('supertest');
const { io: ioClient } = require('socket.io-client');
const { createApp, startServer } = require('../src/app');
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
  password: 'Password123!',
};

const userB = {
  username: 'eshuai',
  name: 'Eric Shuai',
  email: 'eshuai@example.com',
  password: 'Password456!',
};

const trackA = {
  trackId: 'track-a',
  uri: 'spotify:track:track-a',
  title: 'Track A',
  artist: 'Artist A',
};

const trackC = {
  trackId: 'track-c',
  uri: 'spotify:track:track-c',
  title: 'Track C',
  artist: 'Artist C',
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
  musicService.reset();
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
    expect(res.body.queue).toEqual([]);

    const queueRes = await agent.get(`/rooms/${roomId}/music/queue`);
    expect(queueRes.body.currentTrack.trackId).toBe(trackA.trackId);
    expect(queueRes.body.queue).toEqual([]);
  });

  it('places subsequent tracks in the shared queue after current', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);
    await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });
    const res = await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackB.trackId, uri: trackB.uri });

    expect(res.status).toBe(201);
    expect(res.body.queue.map((t) => t.trackId)).toEqual([trackB.trackId]);

    const queueRes = await agent.get(`/rooms/${roomId}/music/queue`);
    expect(queueRes.body.currentTrack.trackId).toBe(trackA.trackId);
    expect(queueRes.body.queue.map((t) => t.trackId)).toEqual([trackB.trackId]);
  });

  it('allows any room member to add to the shared queue', async () => {
    const { agent: agentA, roomId } = await createRoomAsUser(app, userA);
    const roomRes = await agentA.get(`/rooms/${roomId}`);
    const code = roomRes.body.room.code;
    const agentB = await joinRoomAsUser(app, userB, code);

    const res = await agentB
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });

    expect(res.status).toBe(201);

    const queueA = await agentA.get(`/rooms/${roomId}/music/queue`);
    const queueB = await agentB.get(`/rooms/${roomId}/music/queue`);
    expect(queueA.body.currentTrack.trackId).toBe(trackA.trackId);
    expect(queueB.body.currentTrack.trackId).toBe(trackA.trackId);
    expect(queueB.body.currentTrack.trackId).toBe(
      queueA.body.currentTrack.trackId
    );
  });

  it('enriches track metadata when Spotify is linked', async () => {
    spotify.getValidAccessToken.mockResolvedValue('access-token');
    spotify.getTrack.mockResolvedValue({
      trackId: trackA.trackId,
      title: 'Enriched Title',
      artist: 'Enriched Artist',
      albumImage: 'https://example.com/art.jpg',
      uri: trackA.uri,
    });

    const agent = request.agent(app);
    const signupRes = await agent.post('/auth/signup').send(userA);
    const roomRes = await agent.post('/rooms').send({ name: 'Test Room' });
    const roomId = roomRes.body.room._id;
    await linkSpotify(signupRes.body.user._id);

    const res = await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });

    expect(res.status).toBe(201);
    expect(spotify.getTrack).toHaveBeenCalledWith(
      'access-token',
      trackA.trackId
    );

    const queueRes = await agent.get(`/rooms/${roomId}/music/queue`);
    expect(queueRes.body.currentTrack.title).toBe('Enriched Title');
    expect(queueRes.body.currentTrack.artist).toBe('Enriched Artist');
  });

  it('still adds a track when Spotify lookup fails', async () => {
    spotify.getValidAccessToken.mockRejectedValue(
      Object.assign(new Error('Spotify account not linked'), {
        code: 'SPOTIFY_NOT_LINKED',
      })
    );

    const { agent, roomId } = await createRoomAsUser(app, userA);
    const res = await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });

    expect(res.status).toBe(201);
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

  it('advances current track when the playing track is removed', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);
    await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });
    await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackB.trackId, uri: trackB.uri });

    const res = await agent.delete(
      `/rooms/${roomId}/music/queue/${trackA.trackId}`
    );

    expect(res.status).toBe(200);
    expect(res.body.currentTrack.trackId).toBe(trackB.trackId);
    expect(res.body.queue).toEqual([]);
  });

  it('keeps current track when a later queued track is removed', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);
    await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });
    await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackB.trackId, uri: trackB.uri });

    const res = await agent.delete(
      `/rooms/${roomId}/music/queue/${trackB.trackId}`
    );

    expect(res.status).toBe(200);
    expect(res.body.currentTrack.trackId).toBe(trackA.trackId);
    expect(res.body.queue).toEqual([]);
  });

  it('clears playback state when the last track is removed', async () => {
    spotify.getValidAccessToken.mockResolvedValue('access-token');
    spotify.play.mockResolvedValue(undefined);

    const { socket, agent, user, roomId } = await createRoomAndConnect(userA);
    await linkSpotify(user._id);
    await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });
    await agent
      .patch(`/rooms/${roomId}/music/playback`)
      .send({ action: 'play' });

    const res = await agent.delete(
      `/rooms/${roomId}/music/queue/${trackA.trackId}`
    );

    expect(res.status).toBe(200);
    expect(res.body.currentTrack).toBeNull();
    expect(res.body.isPlaying).toBe(false);

    forceClose(socket);
  });

  it('allows any room member to remove a track from the shared queue', async () => {
    const { agent: agentA, roomId } = await createRoomAsUser(app, userA);
    const roomRes = await agentA.get(`/rooms/${roomId}`);
    const code = roomRes.body.room.code;
    const agentB = await joinRoomAsUser(app, userB, code);

    await agentA
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });

    const res = await agentB.delete(
      `/rooms/${roomId}/music/queue/${trackA.trackId}`
    );

    expect(res.status).toBe(200);
    expect(res.body.currentTrack).toBeNull();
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
    await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackC.trackId, uri: trackC.uri });

    const res = await agent
      .patch(`/rooms/${roomId}/music/queue/reorder`)
      .send({ orderedTrackIds: [trackC.trackId, trackB.trackId] });

    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Queue reordered');

    const queueRes = await agent.get(`/rooms/${roomId}/music/queue`);
    expect(queueRes.body.currentTrack.trackId).toBe(trackA.trackId);
    expect(queueRes.body.queue.map((t) => t.trackId)).toEqual([
      trackC.trackId,
      trackB.trackId,
    ]);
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

  it('rejects reorder that omits an existing track', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);
    await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });
    await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackB.trackId, uri: trackB.uri });

    const res = await agent
      .patch(`/rooms/${roomId}/music/queue/reorder`)
      .send({ orderedTrackIds: [trackA.trackId] });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_TRACK_ID');
  });

  it('allows any room member to reorder the shared queue', async () => {
    const { agent: agentA, roomId } = await createRoomAsUser(app, userA);
    const roomRes = await agentA.get(`/rooms/${roomId}`);
    const code = roomRes.body.room.code;
    const agentB = await joinRoomAsUser(app, userB, code);

    await agentA
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });
    await agentA
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackB.trackId, uri: trackB.uri });
    await agentA
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackC.trackId, uri: trackC.uri });

    const res = await agentB
      .patch(`/rooms/${roomId}/music/queue/reorder`)
      .send({ orderedTrackIds: [trackC.trackId, trackB.trackId] });

    expect(res.status).toBe(200);

    const queueRes = await agentA.get(`/rooms/${roomId}/music/queue`);
    expect(queueRes.body.currentTrack.trackId).toBe(trackA.trackId);
    expect(queueRes.body.queue.map((t) => t.trackId)).toEqual([
      trackC.trackId,
      trackB.trackId,
    ]);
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
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackC.trackId, uri: trackC.uri });

    await agent
      .patch(`/rooms/${roomId}/music/queue/reorder`)
      .send({ orderedTrackIds: [trackC.trackId, trackB.trackId] });

    const event = await reorderedPromise;
    expect(event).toBeDefined();

    forceClose(socketA);
    forceClose(socketB);
  });

  it('reorders the pending queue while playing from a playlist context', async () => {
    spotify.getValidAccessToken.mockResolvedValue('access-token');
    spotify.getTrack.mockImplementation(async (_token, trackId) =>
      trackId === trackA.trackId ? trackA : trackB
    );
    spotify.getPlaylistFull.mockResolvedValue({
      uri: 'spotify:playlist:pl-r',
      name: 'Reorder Mix',
      image: null,
      owner: 'Tester',
      tracks: [
        {
          trackId: 'ctx-1',
          title: 'Ctx One',
          artist: 'A',
          albumImage: null,
          uri: 'spotify:track:ctx-1',
        },
      ],
    });

    const { socket, agent, user, roomId } = await createRoomAndConnect(userA);
    await linkSpotify(user._id);

    await agent
      .patch(`/rooms/${roomId}/music/playback`)
      .send({ action: 'playlist', playlistId: 'pl-r' });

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

    const queueRes = await agent.get(`/rooms/${roomId}/music/queue`);
    expect(queueRes.body.currentTrack.trackId).toBe('ctx-1');
    expect(queueRes.body.queue.map((t) => t.trackId)).toEqual([
      trackB.trackId,
      trackA.trackId,
    ]);

    forceClose(socket);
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

  it('sets shared playback state for a linked account without calling Spotify device APIs', async () => {
    spotify.getValidAccessToken.mockResolvedValue('access-token');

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
    expect(spotify.play).not.toHaveBeenCalled();
    expect(spotify.pause).not.toHaveBeenCalled();

    forceClose(socket);
  });

  it('pauses shared playback state', async () => {
    spotify.getValidAccessToken.mockResolvedValue('access-token');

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
    expect(spotify.pause).not.toHaveBeenCalled();

    forceClose(socket);
  });

  it('skips to the next track in shared queue state', async () => {
    spotify.getValidAccessToken.mockResolvedValue('access-token');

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
    expect(res.body.isPlaying).toBe(true);
    expect(spotify.play).not.toHaveBeenCalled();

    forceClose(socket);
  });

  it('clears playback when skipping past the last track', async () => {
    spotify.getValidAccessToken.mockResolvedValue('access-token');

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
    expect(res.body.currentTrack).toBeNull();
    expect(spotify.pause).not.toHaveBeenCalled();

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

  it('allows any linked member to control shared playback', async () => {
    spotify.getValidAccessToken.mockResolvedValue('access-token');
    spotify.play.mockResolvedValue(undefined);
    spotify.pause.mockResolvedValue(undefined);

    const {
      socket: socketA,
      agent: agentA,
      roomId,
      roomCode,
    } = await createRoomAndConnect(userA);
    const { socket: socketB, agent: agentB, user: memberB } =
      await joinRoomAndConnect(userB, roomCode, roomId);

    await agentA
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });
    await linkSpotify(memberB._id);

    const playRes = await agentB
      .patch(`/rooms/${roomId}/music/playback`)
      .send({ action: 'play' });
    expect(playRes.status).toBe(200);
    expect(playRes.body.isPlaying).toBe(true);

    const pauseRes = await agentB
      .patch(`/rooms/${roomId}/music/playback`)
      .send({ action: 'pause' });
    expect(pauseRes.status).toBe(200);
    expect(pauseRes.body.isPlaying).toBe(false);

    const queueA = await agentA.get(`/rooms/${roomId}/music/queue`);
    expect(queueA.body.isPlaying).toBe(false);

    forceClose(socketA);
    forceClose(socketB);
  });
});

describe('PATCH /rooms/:roomId/music/playback/sync', () => {
  const deviceId = 'test-device-id';

  it('requires authentication', async () => {
    const { roomId } = await createRoomAsUser(app, userA);
    const res = await request(app)
      .patch(`/rooms/${roomId}/music/playback/sync`)
      .send({ deviceId });

    expect(res.status).toBe(401);
  });

  it('returns 403 for non-members', async () => {
    const { roomId } = await createRoomAsUser(app, userA);
    const agentB = await signupAgent(userB);

    const res = await agentB
      .patch(`/rooms/${roomId}/music/playback/sync`)
      .send({ deviceId });

    expect(res.status).toBe(403);
  });

  it('returns 401 when Spotify is not linked', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);

    const res = await agent
      .patch(`/rooms/${roomId}/music/playback/sync`)
      .send({ deviceId });

    expect(res.status).toBe(401);
  });

  it('plays the current track on the member device when shared state is playing', async () => {
    spotify.getValidAccessToken.mockResolvedValue('access-token');
    spotify.play.mockResolvedValue(undefined);

    const agent = request.agent(app);
    const signupRes = await agent.post('/auth/signup').send(userA);
    const roomRes = await agent.post('/rooms').send({ name: 'Test Room' });
    const roomId = roomRes.body.room._id;
    await linkSpotify(signupRes.body.user._id);

    await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });
    await agent
      .patch(`/rooms/${roomId}/music/playback`)
      .send({ action: 'play' });

    const res = await agent
      .patch(`/rooms/${roomId}/music/playback/sync`)
      .send({ deviceId });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(spotify.play).toHaveBeenCalledWith(
      'access-token',
      [trackA.uri],
      deviceId,
      expect.any(Number)
    );
    expect(spotify.pause).not.toHaveBeenCalled();
  });

  it('pauses the member device when shared state is not playing', async () => {
    spotify.getValidAccessToken.mockResolvedValue('access-token');
    spotify.pause.mockResolvedValue(undefined);

    const agent = request.agent(app);
    const signupRes = await agent.post('/auth/signup').send(userA);
    const roomRes = await agent.post('/rooms').send({ name: 'Test Room' });
    const roomId = roomRes.body.room._id;
    await linkSpotify(signupRes.body.user._id);

    await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });

    const res = await agent
      .patch(`/rooms/${roomId}/music/playback/sync`)
      .send({ deviceId });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(spotify.pause).toHaveBeenCalledWith('access-token', deviceId);
    expect(spotify.play).not.toHaveBeenCalled();
  });

  it('maps Spotify Premium errors to 403', async () => {
    spotify.getValidAccessToken.mockResolvedValue('access-token');
    spotify.play.mockRejectedValue(
      Object.assign(new Error('Spotify Premium required'), {
        code: 'SPOTIFY_PREMIUM_REQUIRED',
      })
    );

    const agent = request.agent(app);
    const signupRes = await agent.post('/auth/signup').send(userA);
    const roomRes = await agent.post('/rooms').send({ name: 'Test Room' });
    const roomId = roomRes.body.room._id;
    await linkSpotify(signupRes.body.user._id);

    await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });
    await agent
      .patch(`/rooms/${roomId}/music/playback`)
      .send({ action: 'play' });

    const res = await agent
      .patch(`/rooms/${roomId}/music/playback/sync`)
      .send({ deviceId });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('SPOTIFY_PREMIUM_REQUIRED');
  });

  it('maps Spotify no device errors to 404', async () => {
    spotify.getValidAccessToken.mockResolvedValue('access-token');
    spotify.play.mockRejectedValue(
      Object.assign(new Error('No active Spotify device'), {
        code: 'SPOTIFY_NO_DEVICE',
      })
    );

    const agent = request.agent(app);
    const signupRes = await agent.post('/auth/signup').send(userA);
    const roomRes = await agent.post('/rooms').send({ name: 'Test Room' });
    const roomId = roomRes.body.room._id;
    await linkSpotify(signupRes.body.user._id);

    await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });
    await agent
      .patch(`/rooms/${roomId}/music/playback`)
      .send({ action: 'play' });

    const res = await agent
      .patch(`/rooms/${roomId}/music/playback/sync`)
      .send({ deviceId });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('SPOTIFY_NO_DEVICE');
  });
});

describe('MusicQueue persistence and room lifecycle', () => {
  it('creates an empty MusicQueue document when a room is created', async () => {
    const MusicQueue = require('../src/models/MusicQueue');
    const { roomId } = await createRoomAsUser(app, userA);

    const doc = await MusicQueue.findOne({ roomId });
    expect(doc).not.toBeNull();
    expect(doc.tracks).toEqual([]);
    expect(doc.currentIndex).toBe(-1);
    expect(doc.isPlaying).toBe(false);
  });

  it('reloads queue state from Mongo after unload', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);
    await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });
    await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackB.trackId, uri: trackB.uri });

    musicService.unload(roomId);

    const queueRes = await agent.get(`/rooms/${roomId}/music/queue`);
    expect(queueRes.status).toBe(200);
    expect(queueRes.body.currentTrack.trackId).toBe(trackA.trackId);
    expect(queueRes.body.queue.map((t) => t.trackId)).toEqual([trackB.trackId]);
  });

  it('cascades MusicQueue deletion when a room is deleted', async () => {
    const MusicQueue = require('../src/models/MusicQueue');
    const { agent, roomId } = await createRoomAsUser(app, userA);
    await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });

    expect(await MusicQueue.countDocuments({ roomId })).toBe(1);

    const del = await agent.delete(`/rooms/${roomId}`);
    expect(del.status).toBe(200);
    expect(await MusicQueue.countDocuments({ roomId })).toBe(0);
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

  it('keeps playback state and broadcasts isolated between rooms', async () => {
    spotify.getValidAccessToken.mockResolvedValue('access-token');
    spotify.play.mockResolvedValue(undefined);

    const {
      socket: socketOne,
      agent: agentA,
      user: userOne,
      roomId: roomOne,
    } = await createRoomAndConnect(userA);

    const {
      socket: socketTwo,
      agent: agentB,
      roomId: roomTwo,
    } = await createRoomAndConnect(userB);

    let leakedPlayback = null;
    socketTwo.on('music:playback_updated', (payload) => {
      leakedPlayback = payload;
    });

    await linkSpotify(userOne._id);
    await agentA
      .post(`/rooms/${roomOne}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });
    await agentA
      .patch(`/rooms/${roomOne}/music/playback`)
      .send({ action: 'play' });

    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(leakedPlayback).toBeNull();

    const queueOne = await agentA.get(`/rooms/${roomOne}/music/queue`);
    const queueTwo = await agentB.get(`/rooms/${roomTwo}/music/queue`);

    expect(queueOne.body.isPlaying).toBe(true);
    expect(queueTwo.body.isPlaying).toBe(false);
    expect(queueTwo.body.currentTrack).toBeNull();

    forceClose(socketOne);
    forceClose(socketTwo);
  });
});

describe('Playlist context with queue priority', () => {
  const playlist = {
    uri: 'spotify:playlist:pl-1',
    name: 'Focus Mix',
    image: 'https://img/pl.jpg',
    owner: 'Tester',
    tracks: [
      { trackId: 'ctx-1', title: 'Ctx One', artist: 'A', albumImage: null, uri: 'spotify:track:ctx-1' },
      { trackId: 'ctx-2', title: 'Ctx Two', artist: 'A', albumImage: null, uri: 'spotify:track:ctx-2' },
      { trackId: 'ctx-3', title: 'Ctx Three', artist: 'A', albumImage: null, uri: 'spotify:track:ctx-3' },
    ],
  };

  it('plays queued tracks before continuing the playlist', async () => {
    spotify.getValidAccessToken.mockResolvedValue('access-token');
    spotify.getPlaylistFull.mockResolvedValue(playlist);
    spotify.getTrack.mockResolvedValue(trackA);
    spotify.play.mockResolvedValue(undefined);
    spotify.pause.mockResolvedValue(undefined);

    const { socket, agent, user, roomId } = await createRoomAndConnect(userA);
    await linkSpotify(user._id);

    const start = await agent
      .patch(`/rooms/${roomId}/music/playback`)
      .send({ action: 'playlist', playlistId: 'pl-1' });
    expect(start.status).toBe(200);
    expect(start.body.currentTrack.trackId).toBe('ctx-1');
    expect(start.body.isPlaying).toBe(true);
    expect(start.body.context.name).toBe('Focus Mix');

    await agent
      .post(`/rooms/${roomId}/music/queue`)
      .send({ trackId: trackA.trackId, uri: trackA.uri });

    let queue = await agent.get(`/rooms/${roomId}/music/queue`);
    expect(queue.body.currentTrack.trackId).toBe('ctx-1');
    expect(queue.body.queue.map((t) => t.trackId)).toEqual([trackA.trackId]);

    const afterEnd = await agent
      .patch(`/rooms/${roomId}/music/playback`)
      .send({ action: 'skip', endedTrackId: 'ctx-1' });
    expect(afterEnd.body.currentTrack.trackId).toBe(trackA.trackId);

    const backToContext = await agent
      .patch(`/rooms/${roomId}/music/playback`)
      .send({ action: 'skip', endedTrackId: trackA.trackId });
    expect(backToContext.body.currentTrack.trackId).toBe('ctx-2');

    const third = await agent
      .patch(`/rooms/${roomId}/music/playback`)
      .send({ action: 'skip' });
    expect(third.body.currentTrack.trackId).toBe('ctx-3');

    const done = await agent
      .patch(`/rooms/${roomId}/music/playback`)
      .send({ action: 'skip' });
    expect(done.body.currentTrack).toBeNull();
    expect(done.body.isPlaying).toBe(false);

    forceClose(socket);
  });

  it('tracks playback position across pause and resume', async () => {
    spotify.getValidAccessToken.mockResolvedValue('access-token');
    spotify.getPlaylistFull.mockResolvedValue(playlist);
    spotify.play.mockResolvedValue(undefined);
    spotify.pause.mockResolvedValue(undefined);

    const { socket, agent, user, roomId } = await createRoomAndConnect(userA);
    await linkSpotify(user._id);

    await agent
      .patch(`/rooms/${roomId}/music/playback`)
      .send({ action: 'playlist', playlistId: 'pl-1' });

    const started = await agent.get(`/rooms/${roomId}/music/queue`);
    expect(started.body.positionMs).toBeGreaterThanOrEqual(0);
    expect(started.body.positionMs).toBeLessThan(2000);

    await agent
      .patch(`/rooms/${roomId}/music/playback`)
      .send({ action: 'pause' });

    const paused1 = await agent.get(`/rooms/${roomId}/music/queue`);
    const paused2 = await agent.get(`/rooms/${roomId}/music/queue`);
    expect(paused2.body.positionMs).toBe(paused1.body.positionMs);

    await agent.patch(`/rooms/${roomId}/music/playback`).send({ action: 'play' });
    const resumed = await agent.get(`/rooms/${roomId}/music/queue`);
    expect(resumed.body.positionMs).toBeGreaterThanOrEqual(
      paused1.body.positionMs
    );

    forceClose(socket);
  });

  it('ignores stale endedTrackId reports in context mode', async () => {
    spotify.getValidAccessToken.mockResolvedValue('access-token');
    spotify.getPlaylistFull.mockResolvedValue(playlist);
    spotify.play.mockResolvedValue(undefined);

    const { socket, agent, user, roomId } = await createRoomAndConnect(userA);
    await linkSpotify(user._id);

    await agent
      .patch(`/rooms/${roomId}/music/playback`)
      .send({ action: 'playlist', playlistId: 'pl-1' });

    const stale = await agent
      .patch(`/rooms/${roomId}/music/playback`)
      .send({ action: 'skip', endedTrackId: 'ctx-99' });
    expect(stale.body.currentTrack.trackId).toBe('ctx-1');

    forceClose(socket);
  });

  it('rejects playlist action without playlistId and empty playlists', async () => {
    spotify.getValidAccessToken.mockResolvedValue('access-token');
    spotify.getPlaylistFull.mockResolvedValue({ ...playlist, tracks: [] });

    const { socket, agent, user, roomId } = await createRoomAndConnect(userA);
    await linkSpotify(user._id);

    const missing = await agent
      .patch(`/rooms/${roomId}/music/playback`)
      .send({ action: 'playlist' });
    expect(missing.status).toBe(400);
    expect(missing.body.error.code).toBe('MISSING_PLAYLIST_ID');

    const empty = await agent
      .patch(`/rooms/${roomId}/music/playback`)
      .send({ action: 'playlist', playlistId: 'pl-1' });
    expect(empty.status).toBe(400);
    expect(empty.body.error.code).toBe('PLAYLIST_EMPTY');

    forceClose(socket);
  });
});
