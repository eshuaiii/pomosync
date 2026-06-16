const mongoose = require('mongoose');
const { MVP_ROOM_ID } = require('../realtime/room');

const DEFAULT_ROOM_NAME = 'Study Room';

const roomSchema = new mongoose.Schema(
  {
    roomId: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

roomSchema.statics.ensureDefault = async function () {
  return this.findOneAndUpdate(
    { roomId: MVP_ROOM_ID },
    {
      $setOnInsert: {
        roomId: MVP_ROOM_ID,
        name: DEFAULT_ROOM_NAME,
        isActive: true,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
};

module.exports = mongoose.model('Room', roomSchema);
module.exports.DEFAULT_ROOM_NAME = DEFAULT_ROOM_NAME;
