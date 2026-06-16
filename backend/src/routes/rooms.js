const express = require('express');
const User = require('../models/User');
const Room = require('../models/Room');
const { requireAuth } = require('../middleware/auth');
const timerService = require('../realtime/timer');
const { getActiveUserIds } = require('../realtime/presence');

const router = express.Router();

router.use(requireAuth);

async function loadRoom(req, res, next) {
  try {
    const room = await Room.findOne({
      roomId: req.params.roomId,
      isActive: true,
    });

    if (!room) {
      return res.status(404).json({
        error: {
          code: 'ROOM_NOT_FOUND',
          message: 'Room not found',
        },
      });
    }

    req.room = room;
    return next();
  } catch (err) {
    return next(err);
  }
}

async function getActiveParticipants() {
  const activeIds = getActiveUserIds();
  const users = await User.find(
    { _id: { $in: activeIds } },
    'name username profilePhoto'
  );

  return users.map((user) => ({
    userId: user._id,
    name: user.name,
    username: user.username,
    profilePhoto: user.profilePhoto,
  }));
}

// GET /rooms — list the active study room (MVP: always one room)
router.get('/', async (req, res, next) => {
  try {
    const room = await Room.ensureDefault();
    const participantCount = getActiveUserIds().length;

    res.json({
      rooms: [
        {
          roomId: room.roomId,
          name: room.name,
          isActive: room.isActive,
          participantCount,
        },
      ],
    });
  } catch (err) {
    next(err);
  }
});

// GET /rooms/:roomId — room details, online participants, and timer state
router.get('/:roomId', loadRoom, async (req, res, next) => {
  try {
    const participants = await getActiveParticipants();

    res.json({
      roomId: req.room.roomId,
      name: req.room.name,
      isActive: req.room.isActive,
      participants,
      timerState: timerService.toResponse(),
    });
  } catch (err) {
    next(err);
  }
});

// GET /rooms/:roomId/timer
router.get('/:roomId/timer', loadRoom, (req, res) => {
  res.json(timerService.toResponse());
});

// PATCH /rooms/:roomId/timer
router.patch('/:roomId/timer', loadRoom, async (req, res, next) => {
  try {
    const { action, mode } = req.body;

    if (!action || !['start', 'pause', 'reset'].includes(action)) {
      return res.status(400).json({
        error: {
          code: 'INVALID_ACTION',
          message: 'Action must be start, pause, or reset',
        },
      });
    }

    if (mode && !['focus', 'break'].includes(mode)) {
      return res.status(400).json({
        error: {
          code: 'INVALID_MODE',
          message: 'Mode must be focus or break',
        },
      });
    }

    if (action === 'start' && !mode && req.body.hasOwnProperty('mode')) {
      return res.status(400).json({
        error: {
          code: 'INVALID_MODE',
          message: 'Mode must be focus or break',
        },
      });
    }

    let state;
    if (action === 'start') {
      try {
        state = await timerService.start(mode);
      } catch (err) {
        if (err.code === 'ALREADY_RUNNING') {
          return res.status(400).json({
            error: {
              code: 'ALREADY_RUNNING',
              message: 'Timer is already running',
            },
          });
        }
        throw err;
      }
    } else if (action === 'pause') {
      state = await timerService.pause();
    } else {
      state = await timerService.reset();
    }

    res.json(state);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
