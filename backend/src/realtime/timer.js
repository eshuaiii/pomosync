const TimerState = require('../models/TimerState');
const { MVP_ROOM_ID } = require('./room');

// In-memory timer state for the single MVP room.
let io = null;
let tickInterval = null;
let state = null;

async function init(ioInstance) {
  io = ioInstance;
  await reload();
}

async function reload() {
  stopTickLoop();
  const doc = await TimerState.ensureDefault(MVP_ROOM_ID);
  state = {
    roomId: doc.roomId,
    mode: doc.mode,
    remainingSeconds: doc.remainingSeconds,
    isRunning: doc.isRunning,
    startedAt: doc.startedAt,
  };

  if (state.isRunning) {
    const remaining = computeLiveRemaining();
    if (remaining <= 0) {
      await expire();
    } else {
      startTickLoop();
    }
  }
}

function computeLiveRemaining() {
  if (!state.isRunning || !state.startedAt) {
    return state.remainingSeconds;
  }
  const elapsedSeconds = Math.floor(
    (Date.now() - state.startedAt.getTime()) / 1000
  );
  return Math.max(0, state.remainingSeconds - elapsedSeconds);
}

function toResponse() {
  return {
    mode: state.mode,
    remainingSeconds: computeLiveRemaining(),
    isRunning: state.isRunning,
    startedAt: state.startedAt ? state.startedAt.toISOString() : null,
  };
}

async function persist() {
  await TimerState.findOneAndUpdate(
    { roomId: MVP_ROOM_ID },
    {
      mode: state.mode,
      remainingSeconds: state.remainingSeconds,
      isRunning: state.isRunning,
      startedAt: state.startedAt,
    }
  );
}

function broadcast(event) {
  if (io) {
    io.to(MVP_ROOM_ID).emit(event, toResponse());
  }
}

function startTickLoop() {
  if (tickInterval) return;
  tickInterval = setInterval(() => {
    onTick().catch((err) => console.error('Timer tick error:', err));
  }, 1000);
}

function stopTickLoop() {
  if (tickInterval) {
    clearInterval(tickInterval);
    tickInterval = null;
  }
}

async function onTick() {
  if (!state.isRunning) {
    stopTickLoop();
    return;
  }

  broadcast('timer:update');

  if (computeLiveRemaining() <= 0) {
    await expire();
  }
}

async function expire() {
  state.remainingSeconds = 0;
  state.isRunning = false;
  state.startedAt = null;
  stopTickLoop();
  await persist();
  broadcast('timer:expired');
}

async function start(mode) {
  if (state.isRunning) {
    const err = new Error('Timer is already running');
    err.code = 'ALREADY_RUNNING';
    throw err;
  }

  if (mode && mode !== state.mode) {
    state.mode = mode;
    state.remainingSeconds = TimerState.getDurationForMode(mode);
  }

  state.isRunning = true;
  state.startedAt = new Date();
  await persist();
  startTickLoop();
  broadcast('timer:started');
  return toResponse();
}

async function pause() {
  if (!state.isRunning) {
    return toResponse();
  }

  state.remainingSeconds = computeLiveRemaining();
  state.isRunning = false;
  state.startedAt = null;
  stopTickLoop();
  await persist();
  broadcast('timer:paused');
  return toResponse();
}

async function reset() {
  state.remainingSeconds = TimerState.getDurationForMode(state.mode);
  state.isRunning = false;
  state.startedAt = null;
  stopTickLoop();
  await persist();
  broadcast('timer:reset');
  return toResponse();
}

module.exports = {
  init,
  reload,
  toResponse,
  start,
  pause,
  reset,
  stopTickLoop,
};
