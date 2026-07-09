const TimerState = require('../src/models/TimerState');
const { FOCUS_DURATION_SECONDS, BREAK_DURATION_SECONDS } = TimerState;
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

describe('TimerState.createForRoom', () => {
  it('creates a paused focus timer for a room', async () => {
    const fakeRoomId = new (require('mongoose').Types.ObjectId)();
    const state = await TimerState.createForRoom(fakeRoomId);

    expect(state.roomId.toString()).toBe(fakeRoomId.toString());
    expect(state.mode).toBe('focus');
    expect(state.remainingSeconds).toBe(FOCUS_DURATION_SECONDS);
    expect(state.isRunning).toBe(false);
    expect(state.startedAt).toBeNull();
  });
});

describe('TimerState.getDurationForMode', () => {
  it('returns the correct default durations', () => {
    expect(TimerState.getDurationForMode('focus')).toBe(FOCUS_DURATION_SECONDS);
    expect(TimerState.getDurationForMode('break')).toBe(BREAK_DURATION_SECONDS);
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