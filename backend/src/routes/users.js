const express = require('express');
const User = require('../models/User');
const RoomMember = require('../models/RoomMember');
const Task = require('../models/Task');
const { requireAuth } = require('../middleware/auth');
const StudySession = require('../models/StudySession');

const router = express.Router();
router.use(requireAuth);

const POINTS_PER_TASK = 1;

// Only allow http(s) or same-origin relative URLs for user-supplied links so a
// stored `javascript:`/`data:` URL can never reach an href/src on the client.
function isSafeUrl(url) {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed === '') return true; // clearing the photo is allowed
  return /^https?:\/\//i.test(trimmed) || /^(\/|\.\/|\.\.\/)/.test(trimmed);
}

// GET /users/:userId
router.get('/:userId', async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);

    if (!user) {
      return res
        .status(404)
        .json({ code: 'USER_NOT_FOUND', message: 'User not found' });
    }

    const [roomsJoined, tasksCompleted, studySessions] = await Promise.all([
      RoomMember.countDocuments({ user: user._id }),
      Task.countDocuments({ userId: user._id, status: 'completed' }),
      StudySession.aggregate([
        { $match: { userId: user._id } },
        {
          $group: {
            _id: null,
            totalSeconds: { $sum: '$durationSeconds' },
          },
        },
      ]),
    ]);

    const totalSeconds = studySessions[0]?.totalSeconds ?? 0;
    const hoursStudied = Math.round((totalSeconds / 3600) * 10) / 10; // 1 decimal place
    const points = tasksCompleted * POINTS_PER_TASK;
    
    res.json({
      id: user._id,
      username: user.username,
      name: user.name,
      email: user.email,
      profilePhoto: user.profilePhoto,
      roomsJoined,
      tasksCompleted,
      hoursStudied,
      points,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// PATCH /users/:userId
router.patch('/:userId', async (req, res) => {
  try {
    if (req.params.userId !== req.user._id.toString()) {
      return res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'You can only update your own profile',
        },
      });
    }

    const { name, profilePhoto, username } = req.body;
    const update = {};
    if (name !== undefined) update.name = name.trim();
    if (profilePhoto !== undefined) {
      if (!isSafeUrl(profilePhoto)) {
        return res.status(400).json({
          error: {
            code: 'INVALID_PROFILE_PHOTO',
            message: 'Profile photo must be a valid http(s) URL',
          },
        });
      }
      update.profilePhoto = profilePhoto.trim();
    }
    if (username !== undefined) update.username = username.trim();

    if (Object.keys(update).length === 0) {
      return res
        .status(400)
        .json({ code: 'NO_UPDATES', message: 'No updates provided' });
    }

    const user = await User.findByIdAndUpdate(
      req.params.userId,
      { $set: update },
      { new: true, runValidators: true }
    );

    res.json({
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        name: user.name,
        username: user.username,
        profilePhoto: user.profilePhoto,
      },
    });
  } catch (err) {
    if (err.code === 11000 && err.keyPattern?.username) {
      return res.status(409).json({
        error: { code: 'USERNAME_TAKEN', message: 'Username is already taken' },
      });
    }
    next(err);
  }
});

module.exports = router;
