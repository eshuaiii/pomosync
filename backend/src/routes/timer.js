const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { requireRoomMember } = require('../middleware/room');
const timerService = require('../realtime/timer');
const Room = require('../models/Room');

const router = express.Router({ mergeParams: true }); // mergeParams to access :roomId

router.use(requireAuth);
router.use(requireRoomMember);

async function requireTimerControl(req, res, next) {
  try {
    const room = await Room.findById(req.params.roomId, 'settings');
    if (!room) {
      return res.status(404).json({
        error: { code: 'ROOM_NOT_FOUND', message: 'Room not found' },
      });
    }

    if (room.settings?.hostControlsTimer && req.membership.role !== 'host') {
      return res.status(403).json({
        error: {
          code: 'HOST_CONTROLS_TIMER',
          message: 'Only the host can control the timer',
        },
      });
    }

    next();
  } catch (err) {
    next(err);
  }
}

// GET /rooms/:roomId/timer
// Initial sync on reconnect — not for polling
router.get('/', async (req, res, next) => {
  try {
    const state = await timerService.getState(req.params.roomId);
    res.json(state);
  } catch (err) {
    next(err);
  }
});

// PATCH /rooms/:roomId/timer
router.patch('/', requireTimerControl, async (req, res, next) => {
  try {
    const {
      action,
      mode,
      focusDurationSeconds,
      breakDurationSeconds,
      longBreakDurationSeconds,
    } = req.body;

    if (
      !action ||
      !['start', 'pause', 'reset', 'mode', 'configure'].includes(action)
    ) {
      return res.status(400).json({
        error: {
          code: 'INVALID_ACTION',
          message: 'Action must be start, pause, reset, mode, or configure',
        },
      });
    }

    if (action === 'start') {
      if (mode && !['focus', 'break', 'longBreak'].includes(mode)) {
        return res.status(400).json({
          error: {
            code: 'INVALID_MODE',
            message: 'Mode must be focus, break, or longBreak',
          },
        });
      }
      try {
        const state = await timerService.start(req.params.roomId, mode);
        return res.json(state);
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
    }

    if (action === 'pause') {
      const state = await timerService.pause(req.params.roomId);
      return res.json(state);
    }

    if (action === 'mode') {
      if (!mode || !['focus', 'break', 'longBreak'].includes(mode)) {
        return res.status(400).json({
          error: {
            code: 'INVALID_MODE',
            message: 'Mode must be focus, break, or longBreak',
          },
        });
      }
      try {
        const state = await timerService.switchMode(req.params.roomId, mode);
        return res.json(state);
      } catch (err) {
        if (err.code === 'TIMER_RUNNING') {
          return res.status(400).json({
            error: { code: err.code, message: err.message },
          });
        }
        throw err;
      }
    }

    if (action === 'reset') {
      const state = await timerService.reset(req.params.roomId);
      return res.json(state);
    }

    if (action === 'configure') {
      try {
        const state = await timerService.configure(req.params.roomId, {
          focusDurationSeconds,
          breakDurationSeconds,
          longBreakDurationSeconds,
        });
        return res.json(state);
      } catch (err) {
        if (err.code === 'TIMER_RUNNING' || err.code === 'INVALID_DURATION') {
          return res.status(400).json({
            error: { code: err.code, message: err.message },
          });
        }
        throw err;
      }
    }
  } catch (err) {
    next(err);
  }
});

module.exports = router;
