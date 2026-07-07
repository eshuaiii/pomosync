const mongoose = require('mongoose');
const { MVP_ROOM_ID } = require('../realtime/room');

const FOCUS_DURATION_SECONDS = 25 * 60;
const BREAK_DURATION_SECONDS = 5 * 60;
const MIN_DURATION_SECONDS = 60;
const MAX_DURATION_SECONDS = 180 * 60;

const timerStateSchema = new mongoose.Schema(
  {
    roomId: { type: String, required: true, unique: true },
    mode: {
      type: String,
      enum: ['focus', 'break'],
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
    remainingSeconds: {
      type: Number,
      required: true,
      min: 0,
    },
    isRunning: { type: Boolean, default: false },
    startedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

timerStateSchema.statics.getDurationForMode = function (mode, durations = {}) {
  const focus =
    durations.focusDurationSeconds ?? FOCUS_DURATION_SECONDS;
  const breakDuration =
    durations.breakDurationSeconds ?? BREAK_DURATION_SECONDS;
  return mode === 'break' ? breakDuration : focus;
};

timerStateSchema.statics.ensureDefault = async function (roomId = MVP_ROOM_ID) {
  return this.findOneAndUpdate(
    { roomId },
    {
      $setOnInsert: {
        roomId,
        mode: 'focus',
        focusDurationSeconds: FOCUS_DURATION_SECONDS,
        breakDurationSeconds: BREAK_DURATION_SECONDS,
        remainingSeconds: FOCUS_DURATION_SECONDS,
        isRunning: false,
        startedAt: null,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
};

const TimerState = mongoose.model('TimerState', timerStateSchema);

module.exports = TimerState;
module.exports.FOCUS_DURATION_SECONDS = FOCUS_DURATION_SECONDS;
module.exports.BREAK_DURATION_SECONDS = BREAK_DURATION_SECONDS;
module.exports.MIN_DURATION_SECONDS = MIN_DURATION_SECONDS;
module.exports.MAX_DURATION_SECONDS = MAX_DURATION_SECONDS;
