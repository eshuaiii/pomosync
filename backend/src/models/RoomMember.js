const mongoose = require('mongoose');

const roomMemberSchema = new mongoose.Schema(
  {
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    role: {
      type: String,
      enum: ['host', 'participant'],
      default: 'participant',
    },
    isActive: { type: Boolean, default: true },
    lastVisitedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

roomMemberSchema.index({ roomId: 1, userId: 1 }, { unique: true });
roomMemberSchema.index({ userId: 1 });
roomMemberSchema.index({ roomId: 1 });

module.exports = mongoose.model('RoomMember', roomMemberSchema);
