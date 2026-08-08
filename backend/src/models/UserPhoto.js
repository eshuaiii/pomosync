const mongoose = require('mongoose');

// Profile photo bytes live in their own collection (instead of on User) so the
// frequent bulk User queries never pull image buffers into memory.
const userPhotoSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    data: { type: Buffer, required: true },
    contentType: { type: String, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('UserPhoto', userPhotoSchema);
