const express = require('express');
const User = require('../models/User');
const RoomMember = require('../models/RoomMember');
const Task = require('../models/Task');
const Room = require('../models/Room');
const TimerState = require('../models/TimerState');
const MusicQueue = require('../models/MusicQueue');
const ChatMessage = require('../models/ChatMessage');
const { requireAuth } = require('../middleware/auth');
const StudySession = require('../models/StudySession');
const {
  isValidEmail,
  validatePassword,
  passwordErrorMessage,
} = require('../utils/validation');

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
      RoomMember.countDocuments({ userId: user._id }),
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
router.patch('/:userId', async (req, res, next) => {
  try {
    if (req.params.userId !== req.user._id.toString()) {
      return res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'You can only update your own profile',
        },
      });
    }

    const { name, profilePhoto, username, email } = req.body;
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
    if (email !== undefined) {
      const trimmedEmail = email.trim().toLowerCase();
      if (!isValidEmail(trimmedEmail)) {
        return res.status(400).json({
          error: {
            code: 'INVALID_EMAIL',
            message: 'Please enter a valid email address',
          },
        });
      }
      update.email = trimmedEmail;
    }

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
        email: user.email,
        profilePhoto: user.profilePhoto,
      },
    });
  } catch (err) {
    if (err.code === 11000) {
      if (err.keyPattern?.username) {
        return res.status(409).json({
          error: {
            code: 'USERNAME_TAKEN',
            message: 'Username is already taken',
          },
        });
      }
      if (err.keyPattern?.email) {
        return res.status(409).json({
          error: {
            code: 'EMAIL_TAKEN',
            message: 'Email is already in use',
          },
        });
      }
    }
    next(err);
  }
});

// PATCH /users/:userId/password
// Change password; requires the current password for verification.
router.patch('/:userId/password', async (req, res, next) => {
  try {
    if (req.params.userId !== req.user._id.toString()) {
      return res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'You can only update your own password',
        },
      });
    }

    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        error: {
          code: 'MISSING_FIELDS',
          message: 'currentPassword and newPassword are required',
        },
      });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        error: { code: 'USER_NOT_FOUND', message: 'User not found' },
      });
    }

    const matches = await user.comparePassword(currentPassword);
    if (!matches) {
      return res.status(401).json({
        error: {
          code: 'INVALID_PASSWORD',
          message: 'Current password is incorrect',
        },
      });
    }

    const passwordCheck = validatePassword(newPassword);
    if (!passwordCheck.valid) {
      return res.status(400).json({
        error: {
          code: 'WEAK_PASSWORD',
          message: passwordErrorMessage(passwordCheck.errors),
        },
      });
    }

    user.passwordHash = await User.hashPassword(newPassword);
    await user.save();

    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
});

// DELETE /users/:userId
// Deletes the account and cascade-cleans all data owned by or scoped to the user.
router.delete('/:userId', async (req, res, next) => {
  try {
    if (req.params.userId !== req.user._id.toString()) {
      return res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'You can only delete your own account',
        },
      });
    }

    const userId = req.user._id;

    // Rooms this user hosts are torn down entirely (along with all their data).
    const hostedRooms = await Room.find({ hostId: userId }, '_id');
    const hostedRoomIds = hostedRooms.map((room) => room._id);

    const io = req.app.get('io');
    if (io) {
      hostedRoomIds.forEach((roomId) => {
        io.to(roomId.toString()).emit('room:deleted', {
          roomId: roomId.toString(),
        });
      });
    }

    await Promise.all([
      // Hosted rooms + everything scoped to them
      Room.deleteMany({ _id: { $in: hostedRoomIds } }),
      RoomMember.deleteMany({ roomId: { $in: hostedRoomIds } }),
      TimerState.deleteMany({ roomId: { $in: hostedRoomIds } }),
      MusicQueue.deleteMany({ roomId: { $in: hostedRoomIds } }),
      Task.deleteMany({ roomId: { $in: hostedRoomIds } }),
      ChatMessage.deleteMany({ roomId: { $in: hostedRoomIds } }),
      StudySession.deleteMany({ roomId: { $in: hostedRoomIds } }),
      // This user's footprint across every other room
      RoomMember.deleteMany({ userId }),
      Task.deleteMany({ userId }),
      StudySession.deleteMany({ userId }),
      ChatMessage.deleteMany({ userId }),
    ]);

    await User.findByIdAndDelete(userId);

    // End the session now that the account no longer exists.
    req.logout((err) => {
      if (err) return next(err);
      req.session.destroy((destroyErr) => {
        if (destroyErr) return next(destroyErr);
        res.clearCookie('connect.sid');
        return res.json({ message: 'Account deleted successfully' });
      });
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
