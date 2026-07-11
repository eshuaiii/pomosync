const mongoose = require('mongoose');
const crypto = require('crypto');
const DEFAULT_ROOM_NAME = 'Study Room';

const roomSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true },
    hostId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    isActive: { type: Boolean, default: true },
    settings: {
      hostControlsTimer: { type: Boolean, default: false },
      musicSyncEnabled: { type: Boolean, default: false },
      // timer settings are in TimerState model
    },
  },
  { timestamps: true }
);

roomSchema.statics.generateCode = function () {
  return crypto.randomBytes(4).toString('hex').toUpperCase(); // 8-character alphanumeric code
};

// ensures code is unique
roomSchema.statics.createWithCode = async function (data) {
  let attempts = 0;
  while (attempts < 5) {
    try {
      const code = this.generateCode();
      return await this.create({ ...data, code });
    } catch (err) {
      if (err.code === 11000 && err.keyPattern?.code) {
        attempts++;
        continue;
      }
      throw err;
    }
  }
  throw new Error('Failed to generate unique room code');
};

module.exports = mongoose.model('Room', roomSchema);
module.exports.DEFAULT_ROOM_NAME = DEFAULT_ROOM_NAME;
