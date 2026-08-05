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
  username: 'hzhou',
  name: 'Helen Zhou',
  email: 'hzhou@example.com',
  password: 'Password123!',
};

const userB = {
  username: 'aco',
  name: 'Alison Co',
  email: 'aco@example.com',
  password: 'Password456!',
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

async function connectAuthenticatedSocket(userPayload, roomId) {
  const agent = request.agent(app);
  const signupRes = await agent.post('/auth/signup').send(userPayload);
  const cookie = signupRes.headers['set-cookie'][0];

  // join the room so socket middleware passes membership check
  await agent
    .post('/rooms/join')
    .send({ code: signupRes.body.room?.code })
    .catch(() => {});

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

describe('POST /rooms', () => {
  it('requires authentication', async () => {
    const res = await request(app).post('/rooms').send({ name: 'Test Room' });
    expect(res.status).toBe(401);
  });

  it('creates a room and makes the creator the host', async () => {
    const agent = request.agent(app);
    await agent.post('/auth/signup').send(userA);

    const res = await agent.post('/rooms').send({ name: 'CS Study Room' });

    expect(res.status).toBe(201);
    expect(res.body.room.name).toBe('CS Study Room');
    expect(res.body.room.code).toBeDefined();
    expect(res.body.room.code).toHaveLength(8);
  });

  it('uses default name when none provided', async () => {
    const agent = request.agent(app);
    await agent.post('/auth/signup').send(userA);

    const res = await agent.post('/rooms').send({});
    expect(res.status).toBe(201);
    expect(res.body.room.name).toBe('Study Room');
  });
});

describe('POST /rooms/join', () => {
  it('requires authentication', async () => {
    const res = await request(app)
      .post('/rooms/join')
      .send({ code: 'ABCD1234' });
    expect(res.status).toBe(401);
  });

  it('allows a user to join a room via code', async () => {
    const { roomId } = await createRoomAsUser(app, userA);

    // Get the room code
    const agentA = request.agent(app);
    await agentA
      .post('/auth/signup')
      .send({ ...userA, username: 'a2', email: 'a2@test.com' });
    const roomRes = await agentA.post('/rooms').send({ name: 'Test' });
    const code = roomRes.body.room.code;

    const agentB = request.agent(app);
    await agentB.post('/auth/signup').send(userB);
    const res = await agentB.post('/rooms/join').send({ code });

    expect(res.status).toBe(200);
    expect(res.body.room.code).toBe(code);
  });

  it('returns 404 for invalid code', async () => {
    const agent = request.agent(app);
    await agent.post('/auth/signup').send(userA);

    const res = await agent.post('/rooms/join').send({ code: 'INVALID1' });
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('ROOM_NOT_FOUND');
  });

  it('is idempotent — joining twice does not error', async () => {
    const agentA = request.agent(app);
    await agentA.post('/auth/signup').send(userA);
    const roomRes = await agentA.post('/rooms').send({ name: 'Test' });
    const code = roomRes.body.room.code;

    const agentB = request.agent(app);
    await agentB.post('/auth/signup').send(userB);
    await agentB.post('/rooms/join').send({ code });
    const res = await agentB.post('/rooms/join').send({ code });

    expect(res.status).toBe(200);
  });

  it('rejects missing code', async () => {
    const agent = request.agent(app);
    await agent.post('/auth/signup').send(userA);

    const res = await agent.post('/rooms/join').send({});
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('MISSING_CODE');
  });
});

describe('GET /rooms', () => {
  it('requires authentication', async () => {
    const res = await request(app).get('/rooms');
    expect(res.status).toBe(401);
  });

  it('returns rooms the user is a member of', async () => {
    const { agent } = await createRoomAsUser(app, userA);
    const res = await agent.get('/rooms');

    expect(res.status).toBe(200);
    expect(res.body.rooms).toHaveLength(1);
    expect(res.body.rooms[0].role).toBe('host');
  });

  it('returns empty list for a user with no rooms', async () => {
    const agent = request.agent(app);
    await agent.post('/auth/signup').send(userA);

    const res = await agent.get('/rooms');
    expect(res.status).toBe(200);
    expect(res.body.rooms).toEqual([]);
  });
});

describe('GET /rooms/:roomId', () => {
  it('requires authentication', async () => {
    const res = await request(app).get('/rooms/fakeid');
    expect(res.status).toBe(401);
  });

  it('returns 403 for non-members', async () => {
    const { roomId } = await createRoomAsUser(app, userA);

    const agentB = request.agent(app);
    await agentB.post('/auth/signup').send(userB);

    const res = await agentB.get(`/rooms/${roomId}`);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('NOT_A_MEMBER');
  });

  it('returns room details and member list', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);
    const res = await agent.get(`/rooms/${roomId}`);

    expect(res.status).toBe(200);
    expect(res.body.room.name).toBe('Test Room');
    expect(res.body.members).toHaveLength(1);
    expect(res.body.members[0].username).toBe(userA.username);
    expect(res.body.role).toBe('host');
  });
});

describe('PATCH /rooms/:roomId', () => {
  it('allows host to update room name', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);

    const res = await agent
      .patch(`/rooms/${roomId}`)
      .send({ name: 'Updated Name' });

    expect(res.status).toBe(200);
    expect(res.body.room.name).toBe('Updated Name');
  });

  it('returns 403 for non-hosts', async () => {
    const { agent: agentA, roomId } = await createRoomAsUser(app, userA);
    const roomRes = await agentA.get(`/rooms/${roomId}`);
    const code = roomRes.body.room.code;

    const agentB = await joinRoomAsUser(app, userB, code);

    const res = await agentB.patch(`/rooms/${roomId}`).send({ name: 'Hacked' });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });
});

describe('POST /rooms/:roomId/leave', () => {
  it('allows a member to leave', async () => {
    const { agent: agentA, roomId } = await createRoomAsUser(app, userA);
    const roomRes = await agentA.get(`/rooms/${roomId}`);
    const code = roomRes.body.room.code;

    const agentB = await joinRoomAsUser(app, userB, code);

    const res = await agentB.post(`/rooms/${roomId}/leave`);
    expect(res.status).toBe(200);
  });

  it('returns 400 if host tries to leave with other members present', async () => {
    const { agent: agentA, roomId } = await createRoomAsUser(app, userA);
    const roomRes = await agentA.get(`/rooms/${roomId}`);
    const code = roomRes.body.room.code;

    await joinRoomAsUser(app, userB, code);

    const res = await agentA.post(`/rooms/${roomId}/leave`);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('TRANSFER_HOST_FIRST');
  });

  it('deactivates room when last member leaves', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);

    const res = await agent.post(`/rooms/${roomId}/leave`);
    expect(res.status).toBe(200);

    const listRes = await agent.get('/rooms');
    const room = listRes.body.rooms.find((r) => r._id === roomId);
    expect(room).toBeDefined();
    expect(room.isActive).toBe(false);
    expect(room.activeParticipants).toBe(0);
  });
});

describe('DELETE /rooms/:roomId', () => {
  it('allows host to delete room', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);

    const res = await agent.delete(`/rooms/${roomId}`);
    expect(res.status).toBe(200);
  });

  it('returns 403 for non-hosts', async () => {
    const { agent: agentA, roomId } = await createRoomAsUser(app, userA);
    const roomRes = await agentA.get(`/rooms/${roomId}`);
    const code = roomRes.body.room.code;

    const agentB = await joinRoomAsUser(app, userB, code);

    const res = await agentB.delete(`/rooms/${roomId}`);
    expect(res.status).toBe(403);
  });
});

describe('PATCH /rooms/:roomId/host', () => {
  it('allows host to transfer host role', async () => {
    const { agent: agentA, roomId } = await createRoomAsUser(app, userA);
    const roomRes = await agentA.get(`/rooms/${roomId}`);
    const code = roomRes.body.room.code;

    // sign up userB and join
    const agentB = request.agent(app);
    const signupB = await agentB.post('/auth/signup').send(userB);
    await agentB.post('/rooms/join').send({ code });
    const userBId = signupB.body.user._id;

    const res = await agentA
      .patch(`/rooms/${roomId}/host`)
      .send({ newHostId: userBId });

    expect(res.status).toBe(200);

    // verify new host
    const details = await agentA.get(`/rooms/${roomId}`);
    const newHost = details.body.members.find((m) => m._id === userBId);
    expect(newHost.role).toBe('host');
  });

  it('returns 403 for non-hosts', async () => {
    const { agent: agentA, roomId } = await createRoomAsUser(app, userA);
    const roomRes = await agentA.get(`/rooms/${roomId}`);
    const code = roomRes.body.room.code;

    const agentB = request.agent(app);
    const signupB = await agentB.post('/auth/signup').send(userB);
    await agentB.post('/rooms/join').send({ code });

    // agentA's userId
    const meRes = await agentA.get('/auth/me');
    const res = await agentB
      .patch(`/rooms/${roomId}/host`)
      .send({ newHostId: meRes.body._id });

    expect(res.status).toBe(403);
  });

  it('allows the former host to leave after transferring host', async () => {
    const { agent: agentA, roomId } = await createRoomAsUser(app, userA);
    const roomRes = await agentA.get(`/rooms/${roomId}`);
    const code = roomRes.body.room.code;

    const agentB = request.agent(app);
    const signupB = await agentB.post('/auth/signup').send(userB);
    await agentB.post('/rooms/join').send({ code });
    const userBId = signupB.body.user._id;

    const transferRes = await agentA
      .patch(`/rooms/${roomId}/host`)
      .send({ newHostId: userBId });
    expect(transferRes.status).toBe(200);

    const leaveRes = await agentA.post(`/rooms/${roomId}/leave`);
    expect(leaveRes.status).toBe(200);

    const roomsRes = await agentA.get('/rooms');
    const room = roomsRes.body.rooms.find((r) => r._id === roomId);
    expect(room).toBeDefined();
    expect(room.isActive).toBe(true);
    expect(room.activeParticipants).toBe(1);

    const details = await agentB.get(`/rooms/${roomId}`);
    expect(details.status).toBe(200);
    expect(details.body.members).toHaveLength(2);
    expect(details.body.role).toBe('host');
  });

  it('broadcasts room:host_transferred to connected members', async () => {
    const agentA = request.agent(app);
    const signupA = await agentA.post('/auth/signup').send(userA);
    const cookieA = signupA.headers['set-cookie'][0];
    const roomRes = await agentA.post('/rooms').send({ name: 'Host Room' });
    const roomId = roomRes.body.room._id;
    const code = roomRes.body.room.code;

    const agentB = request.agent(app);
    const signupB = await agentB.post('/auth/signup').send(userB);
    const cookieB = signupB.headers['set-cookie'][0];
    await agentB.post('/rooms/join').send({ code });
    const userBId = signupB.body.user._id;

    const socketB = ioClient(`http://localhost:${port}`, {
      extraHeaders: { Cookie: cookieB },
      query: { roomId },
      transports: ['websocket'],
    });
    await new Promise((resolve, reject) => {
      socketB.on('connect', resolve);
      socketB.on('connect_error', reject);
    });

    const transferredPromise = new Promise((resolve) => {
      socketB.on('room:host_transferred', resolve);
    });

    await agentA.patch(`/rooms/${roomId}/host`).send({ newHostId: userBId });

    const event = await transferredPromise;
    expect(event.newHostId).toBe(userBId);
    expect(event.previousHostId).toBe(signupA.body.user._id);

    forceClose(socketB);
  });
});

describe('POST /rooms/:roomId/leave (edge cases)', () => {
  it('allows a participant to re-join the same room by code after leaving', async () => {
    const { agent: agentA, roomId } = await createRoomAsUser(app, userA);
    const roomRes = await agentA.get(`/rooms/${roomId}`);
    const code = roomRes.body.room.code;

    const agentB = await joinRoomAsUser(app, userB, code);
    await agentB.post(`/rooms/${roomId}/leave`);

    const rejoin = await agentB.post('/rooms/join').send({ code });
    expect(rejoin.status).toBe(200);
    expect(rejoin.body.room._id).toBe(roomId);

    const details = await agentB.get(`/rooms/${roomId}`);
    expect(details.status).toBe(200);
    expect(details.body.role).toBe('participant');
  });

  it('keeps the leaver as an inactive member', async () => {
    const { agent: agentA, roomId } = await createRoomAsUser(app, userA);
    const roomRes = await agentA.get(`/rooms/${roomId}`);
    const code = roomRes.body.room.code;

    const agentB = await joinRoomAsUser(app, userB, code);
    await agentB.post(`/rooms/${roomId}/leave`);

    const details = await agentA.get(`/rooms/${roomId}`);
    expect(details.body.members).toHaveLength(2);
    const leaver = details.body.members.find(
      (m) => m.username === userB.username
    );
    expect(leaver.isActive).toBe(false);

    const listRes = await agentB.get('/rooms');
    const room = listRes.body.rooms.find((r) => r._id === roomId);
    expect(room).toBeDefined();
    expect(room.activeParticipants).toBe(1);
  });
});

describe('DELETE /rooms/:roomId (cascade + sockets)', () => {
  it('cascades deletion of tasks and chat messages', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);

    await agent.post(`/rooms/${roomId}/tasks`).send({ title: 'Cascade me' });
    await agent
      .post(`/rooms/${roomId}/messages`)
      .send({ body: 'bye room' });

    const del = await agent.delete(`/rooms/${roomId}`);
    expect(del.status).toBe(200);

    const Task = require('../src/models/Task');
    const ChatMessage = require('../src/models/ChatMessage');
    expect(await Task.countDocuments({ roomId })).toBe(0);
    expect(await ChatMessage.countDocuments({ roomId })).toBe(0);
  });

  it('broadcasts room:deleted to connected members', async () => {
    const agentA = request.agent(app);
    const signupA = await agentA.post('/auth/signup').send(userA);
    const cookieA = signupA.headers['set-cookie'][0];
    const roomRes = await agentA.post('/rooms').send({ name: 'Delete Room' });
    const roomId = roomRes.body.room._id;
    const code = roomRes.body.room.code;

    const agentB = request.agent(app);
    const signupB = await agentB.post('/auth/signup').send(userB);
    const cookieB = signupB.headers['set-cookie'][0];
    await agentB.post('/rooms/join').send({ code });

    const socketB = ioClient(`http://localhost:${port}`, {
      extraHeaders: { Cookie: cookieB },
      query: { roomId },
      transports: ['websocket'],
    });
    await new Promise((resolve, reject) => {
      socketB.on('connect', resolve);
      socketB.on('connect_error', reject);
    });

    const deletedPromise = new Promise((resolve) => {
      socketB.on('room:deleted', resolve);
    });

    await agentA.delete(`/rooms/${roomId}`);

    const event = await deletedPromise;
    expect(event.roomId).toBe(roomId);

    forceClose(socketB);
  });
});
