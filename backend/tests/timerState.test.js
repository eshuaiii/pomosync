const TimerState = require('../src/models/TimerState');
const { FOCUS_DURATION_SECONDS } = TimerState;
const { MVP_ROOM_ID } = require('../src/realtime/room');
const { setupTestDB, teardownTestDB, clearCollections } = require('./setup');

beforeAll(async () => {
  await setupTestDB();
});

afterAll(async () => {
  await teardownTestDB();
});

afterEach(async () => {
  await clearCollections();
});

describe('TimerState.ensureDefault', () => {
  it('creates a paused focus timer for the MVP room', async () => {
    const state = await TimerState.ensureDefault();

    expect(state.roomId).toBe(MVP_ROOM_ID);
    expect(state.mode).toBe('focus');
    expect(state.remainingSeconds).toBe(FOCUS_DURATION_SECONDS);
    expect(state.isRunning).toBe(false);
    expect(state.startedAt).toBeNull();
  });

  it('returns the existing document without overwriting it', async () => {
    await TimerState.ensureDefault();
    await TimerState.findOneAndUpdate(
      { roomId: MVP_ROOM_ID },
      { remainingSeconds: 900, isRunning: true }
    );

    const state = await TimerState.ensureDefault();

    expect(state.remainingSeconds).toBe(900);
    expect(state.isRunning).toBe(true);
  });
});

describe('TimerState.getDurationForMode', () => {
  it('returns the correct default durations', () => {
    expect(TimerState.getDurationForMode('focus')).toBe(25 * 60);
    expect(TimerState.getDurationForMode('break')).toBe(5 * 60);
  });

  it('returns custom durations when provided', () => {
    expect(
      TimerState.getDurationForMode('focus', {
        focusDurationSeconds: 1200,
        breakDurationSeconds: 600,
      })
    ).toBe(1200);
    expect(
      TimerState.getDurationForMode('break', {
        focusDurationSeconds: 1200,
        breakDurationSeconds: 600,
      })
    ).toBe(600);
  });
});
