const TimerState = require('../models/TimerState');
const StudySession = require('../models/StudySession');
const { getActiveUserIds } = require('./presence');

const {
  FOCUS_DURATION_SECONDS,
  BREAK_DURATION_SECONDS,
  LONG_BREAK_DURATION_SECONDS,
  MIN_DURATION_SECONDS,
  MAX_DURATION_SECONDS,
} = TimerState;

let io = null;

// per-room in-memory state
// Map<roomId, { mode, focusDurationSeconds, breakDurationSeconds, longBreakDurationSeconds, remainingSeconds, isRunning, startedAt }>
const roomStates = new Map();

// Map<roomId, intervalId>
const tickIntervals = new Map();

function setIo(ioInstance) {
  io = ioInstance;
}

function normalizeDuration(value) {
  const seconds = Number(value);
  if (
    !Number.isInteger(seconds) ||
    seconds < MIN_DURATION_SECONDS ||
    seconds > MAX_DURATION_SECONDS
  ) {
    const err = new Error(
      `Duration must be an integer between ${MIN_DURATION_SECONDS} and ${MAX_DURATION_SECONDS} seconds`
    );
    err.code = 'INVALID_DURATION';
    err.status = 400;
    throw err;
  }
  return seconds;
}

function getDurationForMode(state, mode) {
  return TimerState.getDurationForMode(mode, state);
}

function computeLiveRemaining(state) {
  if (!state.isRunning || !state.startedAt) {
    return state.remainingSeconds;
  }
  const elapsedSeconds = Math.floor(
    (Date.now() - state.startedAt.getTime()) / 1000
  );
  return Math.max(0, state.remainingSeconds - elapsedSeconds);
}

function toResponse(roomId) {
  const state = roomStates.get(roomId);
  if (!state) return null;
  return {
    mode: state.mode,
    focusDurationSeconds: state.focusDurationSeconds,
    breakDurationSeconds: state.breakDurationSeconds,
    longBreakDurationSeconds: state.longBreakDurationSeconds,
    remainingSeconds: computeLiveRemaining(state),
    isRunning: state.isRunning,
    startedAt: state.startedAt ? state.startedAt.toISOString() : null,
    cycleCount: state.cycleCount,
    longBreakInterval: state.longBreakInterval,
    autoAdvance: state.autoAdvance,
  };
}

async function persist(roomId) {
  const state = roomStates.get(roomId);
  if (!state) return;
  await TimerState.findOneAndUpdate(
    { roomId },
    {
      mode: state.mode,
      focusDurationSeconds: state.focusDurationSeconds,
      breakDurationSeconds: state.breakDurationSeconds,
      longBreakDurationSeconds: state.longBreakDurationSeconds,
      remainingSeconds: state.remainingSeconds,
      isRunning: state.isRunning,
      startedAt: state.startedAt,
      cycleCount: state.cycleCount,
      longBreakInterval: state.longBreakInterval,
      autoAdvance: state.autoAdvance,
    }
  );
}

function broadcast(roomId, event) {
  if (io) {
    io.to(roomId).emit(event, toResponse(roomId));
  }
}

function startTickLoop(roomId) {
  if (tickIntervals.has(roomId)) {
    return; // already running
  }
  const interval = setInterval(() => {
    onTick(roomId).catch((err) =>
      console.error(`Timer tick error for room ${roomId}:`, err)
    );
  }, 1000);
  tickIntervals.set(roomId, interval);
}

function stopTickLoop(roomId) {
  const interval = tickIntervals.get(roomId);
  if (interval) {
    clearInterval(interval);
    tickIntervals.delete(roomId);
  }
}

async function onTick(roomId) {
  const state = roomStates.get(roomId);
  if (!state?.isRunning) {
    stopTickLoop(roomId);
    return;
  }

  broadcast(roomId, 'timer:update');

  if (computeLiveRemaining(state) <= 0) {
    await expire(roomId);
  }
}

async function expire(roomId) {
  const state = roomStates.get(roomId);
  if (!state) return;

  if (state.mode === 'focus') {
    const activeUserIds = getActiveUserIds(roomId);
    if (activeUserIds.length > 0) {
      const sessions = activeUserIds.map((userId) => ({
        userId,
        roomId,
        durationSeconds: state.focusDurationSeconds,
      }));

      StudySession.insertMany(sessions).catch((err) =>
      console.error('Failed to record study sessions:', err)
      );
    }
  }
  
  if (state.mode === 'focus') {
    state.cycleCount += 1;
    state.mode =
      state.cycleCount % state.longBreakInterval === 0 ? 'longBreak' : 'break';
  } else {
    if (state.mode === 'longBreak') {
      state.cycleCount = 0;
    }
    state.mode = 'focus';
  }
  state.remainingSeconds = getDurationForMode(state, state.mode);

  if (state.autoAdvance) {
    state.isRunning = true;
    state.startedAt = new Date();
    startTickLoop(roomId);
  } else {
    state.isRunning = false;
    state.startedAt = null;
    stopTickLoop(roomId);
  }

  await persist(roomId);
  broadcast(roomId, 'timer:expired');
}

async function ensureLoaded(roomId) {
  if (roomStates.has(roomId)) return;

  const doc = await TimerState.findOne({ roomId });
  if (!doc) return;

  const state = {
    mode: doc.mode,
    focusDurationSeconds: doc.focusDurationSeconds ?? FOCUS_DURATION_SECONDS,
    breakDurationSeconds: doc.breakDurationSeconds ?? BREAK_DURATION_SECONDS,
    longBreakDurationSeconds:
      doc.longBreakDurationSeconds ?? LONG_BREAK_DURATION_SECONDS,
    remainingSeconds: doc.remainingSeconds,
    isRunning: doc.isRunning,
    startedAt: doc.startedAt,
    cycleCount: doc.cycleCount ?? 0,
    longBreakInterval: doc.longBreakInterval ?? 4,
    autoAdvance: doc.autoAdvance ?? true,
  };

  roomStates.set(roomId, state);

  if (state.isRunning) {
    const remaining = computeLiveRemaining(state);
    if (remaining <= 0) {
      await expire(roomId);
    } else {
      startTickLoop(roomId);
    }
  }
}

function unload(roomId) {
  stopTickLoop(roomId);
  roomStates.delete(roomId);
}

async function getState(roomId) {
  await ensureLoaded(roomId);
  return toResponse(roomId);
}

async function start(roomId, mode) {
  await ensureLoaded(roomId);
  const state = roomStates.get(roomId);
  if (!state) throw new Error('Timer state not found for room ' + roomId);

  if (state.isRunning) {
    const err = new Error('Timer is already running');
    err.code = 'ALREADY_RUNNING';
    throw err;
  }

  if (mode && mode !== state.mode) {
    state.mode = mode;
    state.remainingSeconds = getDurationForMode(state, mode);
  }

  state.isRunning = true;
  state.startedAt = new Date();
  await persist(roomId);
  startTickLoop(roomId);
  broadcast(roomId, 'timer:started');
  return toResponse(roomId);
}

async function pause(roomId) {
  await ensureLoaded(roomId);
  const state = roomStates.get(roomId);
  if (!state || !state.isRunning) {
    return toResponse(roomId);
  }

  state.remainingSeconds = computeLiveRemaining(state);
  state.isRunning = false;
  state.startedAt = null;
  stopTickLoop(roomId);
  await persist(roomId);
  broadcast(roomId, 'timer:paused');
  return toResponse(roomId);
}

async function reset(roomId) {
  await ensureLoaded(roomId);
  const state = roomStates.get(roomId);
  if (!state) return null;

  state.remainingSeconds = getDurationForMode(state, state.mode);
  state.isRunning = false;
  state.startedAt = null;
  state.cycleCount = 0;
  stopTickLoop(roomId);
  await persist(roomId);
  broadcast(roomId, 'timer:reset');
  return toResponse(roomId);
}

async function switchMode(roomId, mode) {
  await ensureLoaded(roomId);
  const state = roomStates.get(roomId);
  if (!state) return null;

  if (state.isRunning) {
    const err = new Error('Cannot switch modes while the timer is running');
    err.code = 'TIMER_RUNNING';
    err.status = 400;
    throw err;
  }

  state.mode = mode;
  state.remainingSeconds = getDurationForMode(state, mode);
  state.startedAt = null;
  await persist(roomId);
  broadcast(roomId, 'timer:update');
  return toResponse(roomId);
}

async function configure(
  roomId,
  {
    focusDurationSeconds,
    breakDurationSeconds,
    longBreakDurationSeconds,
    longBreakInterval,
    autoAdvance,
  }
) {
  await ensureLoaded(roomId);
  const state = roomStates.get(roomId);
  if (!state) throw new Error('Timer state not found for room ' + roomId);

  if (state.isRunning) {
    const err = new Error('Cannot change durations while the timer is running');
    err.code = 'TIMER_RUNNING';
    err.status = 400;
    throw err;
  }

  const hasFocus = focusDurationSeconds !== undefined;
  const hasBreak = breakDurationSeconds !== undefined;
  const hasLongBreak = longBreakDurationSeconds !== undefined;
  const hasInterval = longBreakInterval !== undefined;
  const hasAutoAdvance = autoAdvance !== undefined;

  if (!hasFocus && !hasBreak && !hasLongBreak && !hasInterval && !hasAutoAdvance) {
    const err = new Error(
      'At least one timer setting is required'
    );
    err.code = 'INVALID_DURATION';
    err.status = 400;
    throw err;
  }

  if (hasInterval) {
    const interval = Number(longBreakInterval);
    if (!Number.isInteger(interval) || interval < 1 || interval > 8) {
      const err = new Error(
        'longBreakInterval must be an integer between 1 and 8'
      );
      err.code = 'INVALID_CYCLE';
      err.status = 400;
      throw err;
    }
    state.longBreakInterval = interval;
    state.cycleCount = state.cycleCount % interval;
  }

  if (hasAutoAdvance) {
    state.autoAdvance = Boolean(autoAdvance);
  }

  if (hasFocus) {
    state.focusDurationSeconds = normalizeDuration(focusDurationSeconds);
    if (state.mode === 'focus') {
      state.remainingSeconds = state.focusDurationSeconds;
    }
  }

  if (hasBreak) {
    state.breakDurationSeconds = normalizeDuration(breakDurationSeconds);
    if (state.mode === 'break') {
      state.remainingSeconds = state.breakDurationSeconds;
    }
  }

  if (hasLongBreak) {
    state.longBreakDurationSeconds = normalizeDuration(longBreakDurationSeconds);
    if (state.mode === 'longBreak') {
      state.remainingSeconds = state.longBreakDurationSeconds;
    }
  }

  await persist(roomId);
  broadcast(roomId, 'timer:configured');
  return toResponse(roomId);
}

module.exports = {
  setIo,
  getState,
  start,
  pause,
  reset,
  switchMode,
  configure,
  ensureLoaded,
  unload,
  toResponse,
  stopTickLoop,
};
