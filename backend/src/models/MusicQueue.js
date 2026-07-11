const mongoose = require('mongoose');

const trackSchema = new mongoose.Schema(
  {
    trackId: { type: String, required: true },
    title: { type: String, required: true },
    artist: { type: String, required: true },
    albumImage: { type: String, default: null },
    uri: { type: String, required: true },
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    addedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const musicQueueSchema = new mongoose.Schema(
  {
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      required: true,
      unique: true,
    },
    tracks: { type: [trackSchema], default: [] },
    currentIndex: { type: Number, default: -1 },
    isPlaying: { type: Boolean, default: false },
  },
  { timestamps: true }
);

musicQueueSchema.statics.createForRoom = async function (roomId) {
  return this.create({
    roomId,
    tracks: [],
    currentIndex: -1,
    isPlaying: false,
  });
};

module.exports = mongoose.model('MusicQueue', musicQueueSchema);
