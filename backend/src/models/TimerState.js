const mongoose = require('mongoose');
const { MVP_ROOM_ID } = require('../realtime/room');

const FOCUS_DURATION_SECONDS = 25 * 60;
const BREAK_DURATION_SECONDS = 5 * 60;

const timerStateSchema = new mongoose.Schema(
  {
    roomId: { type: String, required: true, unique: true },
    mode: {
      type: String,
      enum: ['focus', 'break'],
      default: 'focus',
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

timerStateSchema.statics.getDurationForMode = function (mode) {
  return mode === 'break' ? BREAK_DURATION_SECONDS : FOCUS_DURATION_SECONDS;
};

timerStateSchema.statics.ensureDefault = async function (roomId = MVP_ROOM_ID) {
  return this.findOneAndUpdate(
    { roomId },
    {
      $setOnInsert: {
        roomId,
        mode: 'focus',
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
