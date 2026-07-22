const mongoose = require('mongoose');
const studySessionSchema = new mongoose.Schema(
    {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true },
        durationSeconds: { type: Number, required: true },
    },
    {
        timestamps: true,
    }
);

studySessionSchema.index({ userId: 1 });
studySessionSchema.index({ roomId: 1 });

module.exports = mongoose.model('StudySession', studySessionSchema);