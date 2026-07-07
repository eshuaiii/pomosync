const request = require('supertest');
const { io: ioClient } = require('socket.io-client');
const { createApp, startServer } = require('../src/app');
const Room = require('../src/models/Room');
const TimerState = require('../src/models/TimerState');
const timerService = require('../src/realtime/timer');
const { MVP_ROOM_ID } = require('../src/realtime/room');
const { FOCUS_DURATION_SECONDS, BREAK_DURATION_SECONDS } = TimerState;
const { setupTestDB, teardownTestDB, clearCollections } = require('./setup');

let app, sessionMiddleware, server, port;

const userA = {
  username: 'hzhou',
  name: 'Helen Zhou',
  email: 'hzhou@example.com',
  password: 'ubc123',
};

const userB = {
  username: 'aco',
  name: 'Alison Co',
  email: 'aco@example.com',
  password: 'ubc234',
};

beforeAll(async () => {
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
  timerService.stopTickLoop();
  await clearCollections();
  await Room.ensureDefault();
  await timerService.reload();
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

describe('GET /rooms/:roomId/timer', () => {
  it('returns the default paused focus timer', async () => {
    const agent = await signupAgent(userA);
    const res = await agent.get(`/rooms/${MVP_ROOM_ID}/timer`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      mode: 'focus',
      focusDurationSeconds: FOCUS_DURATION_SECONDS,
      breakDurationSeconds: BREAK_DURATION_SECONDS,
      remainingSeconds: FOCUS_DURATION_SECONDS,
      isRunning: false,
      startedAt: null,
    });
  });

  it('returns 404 for unknown rooms', async () => {
    const agent = await signupAgent(userA);
    const res = await agent.get('/rooms/other-room/timer');

    expect(res.status).toBe(404);
  });

  it('requires authentication', async () => {
    const res = await request(app).get(`/rooms/${MVP_ROOM_ID}/timer`);
    expect(res.status).toBe(401);
  });
});

describe('PATCH /rooms/:roomId/timer', () => {
  it('starts the timer in focus mode', async () => {
    const agent = await signupAgent(userA);
    const res = await agent
      .patch(`/rooms/${MVP_ROOM_ID}/timer`)
      .send({ action: 'start', mode: 'focus' });

    expect(res.status).toBe(200);
    expect(res.body.mode).toBe('focus');
    expect(res.body.remainingSeconds).toBe(FOCUS_DURATION_SECONDS);
    expect(res.body.isRunning).toBe(true);
    expect(res.body.startedAt).not.toBeNull();
  });

  it('pauses a running timer and freezes remaining time', async () => {
    const agent = await signupAgent(userA);
    await agent
      .patch(`/rooms/${MVP_ROOM_ID}/timer`)
      .send({ action: 'start', mode: 'focus' });

    const res = await agent
      .patch(`/rooms/${MVP_ROOM_ID}/timer`)
      .send({ action: 'pause' });

    expect(res.status).toBe(200);
    expect(res.body.isRunning).toBe(false);
    expect(res.body.startedAt).toBeNull();
    expect(res.body.remainingSeconds).toBeLessThanOrEqual(FOCUS_DURATION_SECONDS);
  });

  it('resets the timer to the full duration for the current mode', async () => {
    const agent = await signupAgent(userA);
    await agent
      .patch(`/rooms/${MVP_ROOM_ID}/timer`)
      .send({ action: 'start', mode: 'focus' });
    await agent.patch(`/rooms/${MVP_ROOM_ID}/timer`).send({ action: 'pause' });

    const res = await agent
      .patch(`/rooms/${MVP_ROOM_ID}/timer`)
      .send({ action: 'reset' });

    expect(res.status).toBe(200);
    expect(res.body.mode).toBe('focus');
    expect(res.body.remainingSeconds).toBe(FOCUS_DURATION_SECONDS);
    expect(res.body.isRunning).toBe(false);
    expect(res.body.startedAt).toBeNull();
  });

  it('rejects invalid actions', async () => {
    const agent = await signupAgent(userA);
    const res = await agent
      .patch(`/rooms/${MVP_ROOM_ID}/timer`)
      .send({ action: 'stop' });

    expect(res.status).toBe(400);
  });

  it('rejects starting an already running timer', async () => {
    const agent = await signupAgent(userA);
    await agent
      .patch(`/rooms/${MVP_ROOM_ID}/timer`)
      .send({ action: 'start', mode: 'focus' });

    const res = await agent
      .patch(`/rooms/${MVP_ROOM_ID}/timer`)
      .send({ action: 'start', mode: 'focus' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('ALREADY_RUNNING');
  });

  it('starts the timer in break mode', async () => {
    const agent = await signupAgent(userA);
    const res = await agent
      .patch(`/rooms/${MVP_ROOM_ID}/timer`)
      .send({ action: 'start', mode: 'break' });

    expect(res.status).toBe(200);
    expect(res.body.mode).toBe('break');
    expect(res.body.remainingSeconds).toBe(BREAK_DURATION_SECONDS);
    expect(res.body.isRunning).toBe(true);
  });

  it('rejects invalid timer modes', async () => {
    const agent = await signupAgent(userA);
    const res = await agent
      .patch(`/rooms/${MVP_ROOM_ID}/timer`)
      .send({ action: 'start', mode: 'lunch' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_MODE');
  });

  it('configures custom focus and break durations', async () => {
    const agent = await signupAgent(userA);
    const focusDurationSeconds = 20 * 60;
    const breakDurationSeconds = 10 * 60;

    const res = await agent
      .patch(`/rooms/${MVP_ROOM_ID}/timer`)
      .send({
        action: 'configure',
        focusDurationSeconds,
        breakDurationSeconds,
      });

    expect(res.status).toBe(200);
    expect(res.body.focusDurationSeconds).toBe(focusDurationSeconds);
    expect(res.body.breakDurationSeconds).toBe(breakDurationSeconds);
    expect(res.body.remainingSeconds).toBe(focusDurationSeconds);
    expect(res.body.isRunning).toBe(false);
  });

  it('uses configured durations when starting and resetting', async () => {
    const agent = await signupAgent(userA);
    const focusDurationSeconds = 20 * 60;
    const breakDurationSeconds = 10 * 60;

    await agent.patch(`/rooms/${MVP_ROOM_ID}/timer`).send({
      action: 'configure',
      focusDurationSeconds,
      breakDurationSeconds,
    });

    const startRes = await agent
      .patch(`/rooms/${MVP_ROOM_ID}/timer`)
      .send({ action: 'start', mode: 'break' });

    expect(startRes.body.remainingSeconds).toBe(breakDurationSeconds);

    await agent.patch(`/rooms/${MVP_ROOM_ID}/timer`).send({ action: 'pause' });

    const resetRes = await agent
      .patch(`/rooms/${MVP_ROOM_ID}/timer`)
      .send({ action: 'reset' });

    expect(resetRes.body.remainingSeconds).toBe(breakDurationSeconds);
  });

  it('rejects configuring durations while the timer is running', async () => {
    const agent = await signupAgent(userA);
    await agent
      .patch(`/rooms/${MVP_ROOM_ID}/timer`)
      .send({ action: 'start', mode: 'focus' });

    const res = await agent.patch(`/rooms/${MVP_ROOM_ID}/timer`).send({
      action: 'configure',
      focusDurationSeconds: 20 * 60,
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('TIMER_RUNNING');
  });

  it('rejects invalid duration values', async () => {
    const agent = await signupAgent(userA);
    const res = await agent.patch(`/rooms/${MVP_ROOM_ID}/timer`).send({
      action: 'configure',
      focusDurationSeconds: 30,
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_DURATION');
  });
});

describe('Timer WebSocket broadcasts', () => {
  it('sends timer:update when a user connects', async () => {
    const signupRes = await request(app).post('/auth/signup').send({
      username: 'timerjoin',
      name: 'Timer Join',
      email: 'timerjoin@example.com',
      password: 'password123',
    });
    const cookie = signupRes.headers['set-cookie'][0];

    const socket = ioClient(`http://localhost:${port}`, {
      extraHeaders: { Cookie: cookie },
      transports: ['websocket'],
    });

    const updateEvent = await new Promise((resolve, reject) => {
      socket.once('timer:update', resolve);
      socket.once('connect_error', reject);
      socket.once('connect', () => {});
    });

    expect(updateEvent.mode).toBe('focus');
    expect(updateEvent.isRunning).toBe(false);

    forceClose(socket);
  });

  it('broadcasts timer:started when a user starts the timer', async () => {
    const { socket: socketA } = await connectAuthenticatedSocket(userA);
    const { socket: socketB, agent: agentB } =
      await connectAuthenticatedSocket(userB);

    const startedPromise = new Promise((resolve) => {
      socketA.on('timer:started', resolve);
    });

    await agentB
      .patch(`/rooms/${MVP_ROOM_ID}/timer`)
      .send({ action: 'start', mode: 'focus' });

    const event = await startedPromise;
    expect(event.isRunning).toBe(true);
    expect(event.mode).toBe('focus');

    forceClose(socketA);
    forceClose(socketB);
  });

  it('broadcasts timer:expired and pauses when the timer reaches zero', async () => {
    const { socket: socketA, agent } = await connectAuthenticatedSocket(userA);

    const expiredPromise = new Promise((resolve) => {
      socketA.on('timer:expired', resolve);
    });

    await TimerState.findOneAndUpdate(
      { roomId: MVP_ROOM_ID },
      {
        mode: 'focus',
        remainingSeconds: 1,
        isRunning: true,
        startedAt: new Date(Date.now() - 1000),
      }
    );
    await timerService.reload(); // pick up the DB change above

    const event = await expiredPromise;
    expect(event.remainingSeconds).toBe(0);
    expect(event.isRunning).toBe(false);

    const getRes = await agent.get(`/rooms/${MVP_ROOM_ID}/timer`);
    expect(getRes.body.remainingSeconds).toBe(0);
    expect(getRes.body.isRunning).toBe(false);

    forceClose(socketA);
  });

  it('broadcasts timer:paused when a user pauses the timer', async () => {
    const { socket: socketA } = await connectAuthenticatedSocket(userA);
    const { socket: socketB, agent: agentB } =
      await connectAuthenticatedSocket(userB);

    await agentB
      .patch(`/rooms/${MVP_ROOM_ID}/timer`)
      .send({ action: 'start', mode: 'focus' });

    const pausedPromise = new Promise((resolve) => {
      socketA.on('timer:paused', resolve);
    });

    await agentB.patch(`/rooms/${MVP_ROOM_ID}/timer`).send({ action: 'pause' });

    const event = await pausedPromise;
    expect(event.isRunning).toBe(false);

    forceClose(socketA);
    forceClose(socketB);
  });

  it('broadcasts timer:reset when a user resets the timer', async () => {
    const { socket: socketA } = await connectAuthenticatedSocket(userA);
    const { socket: socketB, agent: agentB } =
      await connectAuthenticatedSocket(userB);

    await agentB
      .patch(`/rooms/${MVP_ROOM_ID}/timer`)
      .send({ action: 'start', mode: 'focus' });
    await agentB.patch(`/rooms/${MVP_ROOM_ID}/timer`).send({ action: 'pause' });

    const resetPromise = new Promise((resolve) => {
      socketA.on('timer:reset', resolve);
    });

    await agentB.patch(`/rooms/${MVP_ROOM_ID}/timer`).send({ action: 'reset' });

    const event = await resetPromise;
    expect(event.isRunning).toBe(false);
    expect(event.remainingSeconds).toBe(FOCUS_DURATION_SECONDS);

    forceClose(socketA);
    forceClose(socketB);
  });

  it('broadcasts timer:configured when durations change', async () => {
    const { socket: socketA } = await connectAuthenticatedSocket(userA);
    const { socket: socketB, agent: agentB } =
      await connectAuthenticatedSocket(userB);

    const configuredPromise = new Promise((resolve) => {
      socketA.on('timer:configured', resolve);
    });

    await agentB.patch(`/rooms/${MVP_ROOM_ID}/timer`).send({
      action: 'configure',
      focusDurationSeconds: 20 * 60,
      breakDurationSeconds: 10 * 60,
    });

    const event = await configuredPromise;
    expect(event.focusDurationSeconds).toBe(20 * 60);
    expect(event.breakDurationSeconds).toBe(10 * 60);
    expect(event.remainingSeconds).toBe(20 * 60);

    forceClose(socketA);
    forceClose(socketB);
  });
});
