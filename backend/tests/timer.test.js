const request = require('supertest');
const { io: ioClient } = require('socket.io-client');
const { createApp, startServer } = require('../src/app');
const TimerState = require('../src/models/TimerState');
const timerService = require('../src/realtime/timer');
const {
  FOCUS_DURATION_SECONDS,
  BREAK_DURATION_SECONDS,
  LONG_BREAK_DURATION_SECONDS,
} = TimerState;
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

async function signupAgent(userPayload) {
  const agent = request.agent(app);
  await agent.post('/auth/signup').send(userPayload);
  return agent;
}

/**
 * Creates a room as userA and connects an authenticated socket scoped to that room.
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
 * Signs up a user, joins a room, and connects a socket scoped to that room.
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

describe('GET /rooms/:roomId/timer', () => {
  it('returns the default paused focus timer', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);
    const res = await agent.get(`/rooms/${roomId}/timer`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      mode: 'focus',
      focusDurationSeconds: FOCUS_DURATION_SECONDS,
      breakDurationSeconds: BREAK_DURATION_SECONDS,
      longBreakDurationSeconds: LONG_BREAK_DURATION_SECONDS,
      remainingSeconds: FOCUS_DURATION_SECONDS,
      isRunning: false,
      cycleCount: 0,
      longBreakInterval: 4,
      autoAdvance: true,
      startedAt: null,
    });
  });

  it('returns 403 for non-members', async () => {
    const { roomId } = await createRoomAsUser(app, userA);

    const agentB = await signupAgent(userB);
    const res = await agentB.get(`/rooms/${roomId}/timer`);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('NOT_A_MEMBER');
  });

  it('requires authentication', async () => {
    const { roomId } = await createRoomAsUser(app, userA);
    const res = await request(app).get(`/rooms/${roomId}/timer`);
    expect(res.status).toBe(401);
  });
});

describe('PATCH /rooms/:roomId/timer', () => {
  it('starts the timer in focus mode', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);
    const res = await agent
      .patch(`/rooms/${roomId}/timer`)
      .send({ action: 'start', mode: 'focus' });

    expect(res.status).toBe(200);
    expect(res.body.mode).toBe('focus');
    expect(res.body.remainingSeconds).toBe(FOCUS_DURATION_SECONDS);
    expect(res.body.isRunning).toBe(true);
    expect(res.body.startedAt).not.toBeNull();
  });

  it('starts the timer in break mode', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);
    const res = await agent
      .patch(`/rooms/${roomId}/timer`)
      .send({ action: 'start', mode: 'break' });

    expect(res.status).toBe(200);
    expect(res.body.mode).toBe('break');
    expect(res.body.remainingSeconds).toBe(BREAK_DURATION_SECONDS);
    expect(res.body.isRunning).toBe(true);
  });

  it('starts the timer in long break mode', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);
    const res = await agent
      .patch(`/rooms/${roomId}/timer`)
      .send({ action: 'start', mode: 'longBreak' });

    expect(res.status).toBe(200);
    expect(res.body.mode).toBe('longBreak');
    expect(res.body.remainingSeconds).toBe(LONG_BREAK_DURATION_SECONDS);
    expect(res.body.isRunning).toBe(true);
  });

  it('pauses a running timer and freezes remaining time', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);
    await agent
      .patch(`/rooms/${roomId}/timer`)
      .send({ action: 'start', mode: 'focus' });

    const res = await agent
      .patch(`/rooms/${roomId}/timer`)
      .send({ action: 'pause' });

    expect(res.status).toBe(200);
    expect(res.body.isRunning).toBe(false);
    expect(res.body.startedAt).toBeNull();
    expect(res.body.remainingSeconds).toBeLessThanOrEqual(
      FOCUS_DURATION_SECONDS
    );
  });

  it('resets the timer to the full duration for the current mode', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);
    await agent
      .patch(`/rooms/${roomId}/timer`)
      .send({ action: 'start', mode: 'focus' });
    await agent.patch(`/rooms/${roomId}/timer`).send({ action: 'pause' });

    const res = await agent
      .patch(`/rooms/${roomId}/timer`)
      .send({ action: 'reset' });

    expect(res.status).toBe(200);
    expect(res.body.mode).toBe('focus');
    expect(res.body.remainingSeconds).toBe(FOCUS_DURATION_SECONDS);
    expect(res.body.isRunning).toBe(false);
    expect(res.body.startedAt).toBeNull();
  });

  it('switches mode without starting the timer', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);

    const res = await agent
      .patch(`/rooms/${roomId}/timer`)
      .send({ action: 'mode', mode: 'break' });

    expect(res.status).toBe(200);
    expect(res.body.mode).toBe('break');
    expect(res.body.remainingSeconds).toBe(BREAK_DURATION_SECONDS);
    expect(res.body.isRunning).toBe(false);
    expect(res.body.startedAt).toBeNull();
  });

  it('rejects switching mode while the timer is running', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);
    await agent
      .patch(`/rooms/${roomId}/timer`)
      .send({ action: 'start', mode: 'focus' });

    const res = await agent
      .patch(`/rooms/${roomId}/timer`)
      .send({ action: 'mode', mode: 'break' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('TIMER_RUNNING');
  });

  it('rejects invalid actions', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);
    const res = await agent
      .patch(`/rooms/${roomId}/timer`)
      .send({ action: 'stop' });

    expect(res.status).toBe(400);
  });

  it('rejects invalid timer modes', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);
    const res = await agent
      .patch(`/rooms/${roomId}/timer`)
      .send({ action: 'start', mode: 'lunch' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_MODE');
  });

  it('rejects starting an already running timer', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);
    await agent
      .patch(`/rooms/${roomId}/timer`)
      .send({ action: 'start', mode: 'focus' });

    const res = await agent
      .patch(`/rooms/${roomId}/timer`)
      .send({ action: 'start', mode: 'focus' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('ALREADY_RUNNING');
  });

  it('configures custom focus and break durations', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);
    const focusDurationSeconds = 20 * 60;
    const breakDurationSeconds = 10 * 60;

    const res = await agent.patch(`/rooms/${roomId}/timer`).send({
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
    const { agent, roomId } = await createRoomAsUser(app, userA);
    const focusDurationSeconds = 20 * 60;
    const breakDurationSeconds = 10 * 60;

    await agent.patch(`/rooms/${roomId}/timer`).send({
      action: 'configure',
      focusDurationSeconds,
      breakDurationSeconds,
    });

    const startRes = await agent
      .patch(`/rooms/${roomId}/timer`)
      .send({ action: 'start', mode: 'break' });

    expect(startRes.body.remainingSeconds).toBe(breakDurationSeconds);

    await agent.patch(`/rooms/${roomId}/timer`).send({ action: 'pause' });

    const resetRes = await agent
      .patch(`/rooms/${roomId}/timer`)
      .send({ action: 'reset' });

    expect(resetRes.body.remainingSeconds).toBe(breakDurationSeconds);
  });

  it('configures a custom long break duration and uses it when starting', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);
    const longBreakDurationSeconds = 20 * 60;

    const configureRes = await agent.patch(`/rooms/${roomId}/timer`).send({
      action: 'configure',
      longBreakDurationSeconds,
    });

    expect(configureRes.status).toBe(200);
    expect(configureRes.body.longBreakDurationSeconds).toBe(
      longBreakDurationSeconds
    );

    const startRes = await agent
      .patch(`/rooms/${roomId}/timer`)
      .send({ action: 'start', mode: 'longBreak' });

    expect(startRes.body.remainingSeconds).toBe(longBreakDurationSeconds);
  });

  it('rejects configuring durations while the timer is running', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);
    await agent
      .patch(`/rooms/${roomId}/timer`)
      .send({ action: 'start', mode: 'focus' });

    const res = await agent.patch(`/rooms/${roomId}/timer`).send({
      action: 'configure',
      focusDurationSeconds: 20 * 60,
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('TIMER_RUNNING');
  });

  it('rejects invalid duration values', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);
    const res = await agent.patch(`/rooms/${roomId}/timer`).send({
      action: 'configure',
      focusDurationSeconds: 30, // below MIN_DURATION_SECONDS
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_DURATION');
  });

  it('returns 403 for non-members', async () => {
    const { roomId } = await createRoomAsUser(app, userA);

    const agentB = await signupAgent(userB);
    const res = await agentB
      .patch(`/rooms/${roomId}/timer`)
      .send({ action: 'start', mode: 'focus' });

    expect(res.status).toBe(403);
  });
});

describe('Timer WebSocket broadcasts', () => {
  it('sends timer:update when a user connects', async () => {
    const { socket } = await createRoomAndConnect(userA);

    const updateEvent = await new Promise((resolve, reject) => {
      socket.once('timer:update', resolve);
      socket.once('connect_error', reject);
    });

    expect(updateEvent.mode).toBe('focus');
    expect(updateEvent.isRunning).toBe(false);

    forceClose(socket);
  });

  it('broadcasts timer:started when a user starts the timer', async () => {
    const {
      socket: socketA,
      roomId,
      roomCode,
    } = await createRoomAndConnect(userA);
    const { socket: socketB, agent: agentB } = await joinRoomAndConnect(
      userB,
      roomCode,
      roomId
    );

    const startedPromise = new Promise((resolve) => {
      socketA.on('timer:started', resolve);
    });

    await agentB
      .patch(`/rooms/${roomId}/timer`)
      .send({ action: 'start', mode: 'focus' });

    const event = await startedPromise;
    expect(event.isRunning).toBe(true);
    expect(event.mode).toBe('focus');

    forceClose(socketA);
    forceClose(socketB);
  });

  it('broadcasts timer:paused when a user pauses the timer', async () => {
    const {
      socket: socketA,
      roomId,
      roomCode,
    } = await createRoomAndConnect(userA);
    const { socket: socketB, agent: agentB } = await joinRoomAndConnect(
      userB,
      roomCode,
      roomId
    );

    await agentB
      .patch(`/rooms/${roomId}/timer`)
      .send({ action: 'start', mode: 'focus' });

    const pausedPromise = new Promise((resolve) => {
      socketA.on('timer:paused', resolve);
    });

    await agentB.patch(`/rooms/${roomId}/timer`).send({ action: 'pause' });

    const event = await pausedPromise;
    expect(event.isRunning).toBe(false);

    forceClose(socketA);
    forceClose(socketB);
  });

  it('broadcasts timer:reset when a user resets the timer', async () => {
    const {
      socket: socketA,
      roomId,
      roomCode,
    } = await createRoomAndConnect(userA);
    const { socket: socketB, agent: agentB } = await joinRoomAndConnect(
      userB,
      roomCode,
      roomId
    );

    await agentB
      .patch(`/rooms/${roomId}/timer`)
      .send({ action: 'start', mode: 'focus' });
    await agentB.patch(`/rooms/${roomId}/timer`).send({ action: 'pause' });

    const resetPromise = new Promise((resolve) => {
      socketA.on('timer:reset', resolve);
    });

    await agentB.patch(`/rooms/${roomId}/timer`).send({ action: 'reset' });

    const event = await resetPromise;
    expect(event.isRunning).toBe(false);
    expect(event.remainingSeconds).toBe(FOCUS_DURATION_SECONDS);

    forceClose(socketA);
    forceClose(socketB);
  });

  it('broadcasts timer:configured when durations change', async () => {
    const {
      socket: socketA,
      roomId,
      roomCode,
    } = await createRoomAndConnect(userA);
    const { socket: socketB, agent: agentB } = await joinRoomAndConnect(
      userB,
      roomCode,
      roomId
    );

    const configuredPromise = new Promise((resolve) => {
      socketA.on('timer:configured', resolve);
    });

    await agentB.patch(`/rooms/${roomId}/timer`).send({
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

  it('broadcasts timer:expired when the timer reaches zero', async () => {
    const {
      socket: socketA,
      agent,
      roomId,
    } = await createRoomAndConnect(userA);

    // Start the timer so it gets loaded into memory
    await agent
      .patch(`/rooms/${roomId}/timer`)
      .send({ action: 'start', mode: 'focus' });

    const expiredPromise = new Promise((resolve) => {
      socketA.on('timer:expired', resolve);
    });

    // Manipulate DB to near-zero and reload the room's timer in memory
    await TimerState.findOneAndUpdate(
      { roomId },
      {
        remainingSeconds: 1,
        isRunning: true,
        startedAt: new Date(Date.now() - 2000), // started 2 seconds ago
      }
    );

    // Unload and reload so the service picks up the new DB state
    timerService.unload(roomId);
    await timerService.ensureLoaded(roomId);

    const event = await expiredPromise;
    expect(event.mode).toBe('break');
    expect(event.remainingSeconds).toBe(BREAK_DURATION_SECONDS);
    expect(event.isRunning).toBe(true);
    expect(event.cycleCount).toBe(1);

    forceClose(socketA);
  });

  it('advances through the full pomodoro cycle with a long break', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);
    await agent.patch(`/rooms/${roomId}/timer`).send({
      action: 'configure',
      longBreakInterval: 2,
    });

    const forceExpire = async () => {
      await TimerState.findOneAndUpdate(
        { roomId },
        {
          remainingSeconds: 1,
          isRunning: true,
          startedAt: new Date(Date.now() - 2000),
        }
      );
      timerService.unload(roomId);
      await timerService.ensureLoaded(roomId);
    };

    await agent
      .patch(`/rooms/${roomId}/timer`)
      .send({ action: 'start', mode: 'focus' });

    await forceExpire();
    let res = await agent.get(`/rooms/${roomId}/timer`);
    expect(res.body.mode).toBe('break');
    expect(res.body.cycleCount).toBe(1);
    expect(res.body.isRunning).toBe(true);

    await forceExpire();
    res = await agent.get(`/rooms/${roomId}/timer`);
    expect(res.body.mode).toBe('focus');
    expect(res.body.cycleCount).toBe(1);

    await forceExpire();
    res = await agent.get(`/rooms/${roomId}/timer`);
    expect(res.body.mode).toBe('longBreak');
    expect(res.body.cycleCount).toBe(2);

    await forceExpire();
    res = await agent.get(`/rooms/${roomId}/timer`);
    expect(res.body.mode).toBe('focus');
    expect(res.body.cycleCount).toBe(0);
  });

  it('pauses at the next session when autoAdvance is off', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);
    await agent.patch(`/rooms/${roomId}/timer`).send({
      action: 'configure',
      autoAdvance: false,
    });

    await agent
      .patch(`/rooms/${roomId}/timer`)
      .send({ action: 'start', mode: 'focus' });

    await TimerState.findOneAndUpdate(
      { roomId },
      {
        remainingSeconds: 1,
        isRunning: true,
        startedAt: new Date(Date.now() - 2000),
      }
    );
    timerService.unload(roomId);
    await timerService.ensureLoaded(roomId);

    const res = await agent.get(`/rooms/${roomId}/timer`);
    expect(res.body.mode).toBe('break');
    expect(res.body.isRunning).toBe(false);
    expect(res.body.remainingSeconds).toBe(BREAK_DURATION_SECONDS);
  });

  it('rejects an invalid longBreakInterval', async () => {
    const { agent, roomId } = await createRoomAsUser(app, userA);
    const res = await agent.patch(`/rooms/${roomId}/timer`).send({
      action: 'configure',
      longBreakInterval: 0,
    });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_CYCLE');
  });
});

describe('hostControlsTimer room setting', () => {
  it('allows any member to control the timer when hostControlsTimer is false', async () => {
    const {
      socket: socketA,
      agent: agentA,
      roomId,
      roomCode,
    } = await createRoomAndConnect(userA);
    const { socket: socketB, agent: agentB } = await joinRoomAndConnect(
      userB,
      roomCode,
      roomId
    );

    // hostControlsTimer defaults to false — member should be able to start
    const res = await agentB
      .patch(`/rooms/${roomId}/timer`)
      .send({ action: 'start', mode: 'focus' });

    expect(res.status).toBe(200);
    expect(res.body.isRunning).toBe(true);

    forceClose(socketA);
    forceClose(socketB);
  });

  it('blocks non-host from controlling the timer when hostControlsTimer is true', async () => {
    const {
      agent: agentA,
      roomId,
      roomCode,
    } = await createRoomAndConnect(userA);

    // Enable hostControlsTimer
    await agentA
      .patch(`/rooms/${roomId}`)
      .send({ settings: { hostControlsTimer: true } });

    const { agent: agentB } = await joinRoomAndConnect(userB, roomCode, roomId);

    const res = await agentB
      .patch(`/rooms/${roomId}/timer`)
      .send({ action: 'start', mode: 'focus' });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('HOST_CONTROLS_TIMER');
  });

  it('allows host to control the timer when hostControlsTimer is true', async () => {
    const { socket, agent: agentA, roomId } = await createRoomAndConnect(userA);

    await agentA
      .patch(`/rooms/${roomId}`)
      .send({ settings: { hostControlsTimer: true } });

    const res = await agentA
      .patch(`/rooms/${roomId}/timer`)
      .send({ action: 'start', mode: 'focus' });

    expect(res.status).toBe(200);
    expect(res.body.isRunning).toBe(true);

    forceClose(socket);
  });

  it('applies to all actions including configure', async () => {
    const {
      agent: agentA,
      roomId,
      roomCode,
    } = await createRoomAndConnect(userA);

    await agentA
      .patch(`/rooms/${roomId}`)
      .send({ settings: { hostControlsTimer: true } });

    const { agent: agentB } = await joinRoomAndConnect(userB, roomCode, roomId);

    const res = await agentB.patch(`/rooms/${roomId}/timer`).send({
      action: 'configure',
      focusDurationSeconds: 20 * 60,
    });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('HOST_CONTROLS_TIMER');
  });
});

describe('Cross-room timer isolation', () => {
  it('keeps timer state and broadcasts isolated between rooms', async () => {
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

    let leakedStart = null;
    socketTwo.on('timer:started', (payload) => {
      leakedStart = payload;
    });

    await agentA
      .patch(`/rooms/${roomOne}/timer`)
      .send({ action: 'start', mode: 'break' });

    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(leakedStart).toBeNull();

    const roomOneTimer = await agentA.get(`/rooms/${roomOne}/timer`);
    const roomTwoTimer = await agentB.get(`/rooms/${roomTwo}/timer`);

    expect(roomOneTimer.body.isRunning).toBe(true);
    expect(roomOneTimer.body.mode).toBe('break');
    expect(roomTwoTimer.body.isRunning).toBe(false);
    expect(roomTwoTimer.body.mode).toBe('focus');
    expect(roomTwoTimer.body.remainingSeconds).toBe(FOCUS_DURATION_SECONDS);

    forceClose(socketOne);
    forceClose(socketTwo);
  });
});
