const mongoose = require('mongoose');

const FOCUS_DURATION_SECONDS = 25 * 60;
const BREAK_DURATION_SECONDS = 5 * 60;
const LONG_BREAK_DURATION_SECONDS = 15 * 60;
const MIN_DURATION_SECONDS = 60;
const MAX_DURATION_SECONDS = 180 * 60;

const timerStateSchema = new mongoose.Schema(
  {
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      required: true,
      unique: true,
    },
    mode: {
      type: String,
      enum: ['focus', 'break', 'longBreak'],
      default: 'focus',
    },
    focusDurationSeconds: {
      type: Number,
      default: FOCUS_DURATION_SECONDS,
      min: MIN_DURATION_SECONDS,
      max: MAX_DURATION_SECONDS,
    },
    breakDurationSeconds: {
      type: Number,
      default: BREAK_DURATION_SECONDS,
      min: MIN_DURATION_SECONDS,
      max: MAX_DURATION_SECONDS,
    },
    longBreakDurationSeconds: {
      type: Number,
      default: LONG_BREAK_DURATION_SECONDS,
      min: MIN_DURATION_SECONDS,
      max: MAX_DURATION_SECONDS,
    },
    cycleCount: { type: Number, default: 0 },
    longBreakInterval: { type: Number, default: 4 },
    autoAdvance: { type: Boolean, default: true },
    remainingSeconds: {
      type: Number,
      default: FOCUS_DURATION_SECONDS,
      required: true,
      min: 0,
    },
    isRunning: { type: Boolean, default: false },
    startedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

timerStateSchema.statics.getDurationForMode = function (mode, durations = {}) {
  const focus = durations.focusDurationSeconds ?? FOCUS_DURATION_SECONDS;
  const breakDuration =
    durations.breakDurationSeconds ?? BREAK_DURATION_SECONDS;
  const longBreakDuration =
    durations.longBreakDurationSeconds ?? LONG_BREAK_DURATION_SECONDS;
  if (mode === 'break') return breakDuration;
  if (mode === 'longBreak') return longBreakDuration;
  return focus;
};

timerStateSchema.statics.createForRoom = async function (roomId) {
  return this.create({
    roomId,
    mode: 'focus',
    focusDurationSeconds: FOCUS_DURATION_SECONDS,
    breakDurationSeconds: BREAK_DURATION_SECONDS,
    longBreakDurationSeconds: LONG_BREAK_DURATION_SECONDS,
    remainingSeconds: FOCUS_DURATION_SECONDS,
    isRunning: false,
    startedAt: null,
  });
};

const TimerState = mongoose.model('TimerState', timerStateSchema);

module.exports = TimerState;
module.exports.FOCUS_DURATION_SECONDS = FOCUS_DURATION_SECONDS;
module.exports.BREAK_DURATION_SECONDS = BREAK_DURATION_SECONDS;
module.exports.LONG_BREAK_DURATION_SECONDS = LONG_BREAK_DURATION_SECONDS;
module.exports.MIN_DURATION_SECONDS = MIN_DURATION_SECONDS;
module.exports.MAX_DURATION_SECONDS = MAX_DURATION_SECONDS;
