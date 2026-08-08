const mongoose = require('mongoose');
const crypto = require('crypto');
const DEFAULT_ROOM_NAME = 'Study Room';
const MAX_MEMBERS = 10;
const CODE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const roomSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true },
    codeExpiresAt: {
      type: Date,
      default: () => new Date(Date.now() + CODE_TTL_MS),
    },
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

// Rotates to a fresh unique code. With onlyIfExpired, the conditional update
// makes concurrent rotations race-safe: one writer wins, others get null.
roomSchema.statics.rotateCode = async function (roomId, onlyIfExpired = false) {
  let attempts = 0;
  while (attempts < 5) {
    const code = this.generateCode();
    const filter = onlyIfExpired
      ? { _id: roomId, codeExpiresAt: { $lt: new Date() } }
      : { _id: roomId };
    try {
      return await this.findOneAndUpdate(
        filter,
        { code, codeExpiresAt: new Date(Date.now() + CODE_TTL_MS) },
        { new: true }
      );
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
module.exports.MAX_MEMBERS = MAX_MEMBERS;
module.exports.CODE_TTL_MS = CODE_TTL_MS;
