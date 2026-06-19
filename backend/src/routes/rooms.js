const express = require('express');
const User = require('../models/User');
const Room = require('../models/Room');
const { requireAuth } = require('../middleware/auth');
const timerService = require('../realtime/timer');
const musicService = require('../realtime/music');
const spotify = require('../services/spotify');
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

// ---------------------------------------------------------------------------
// Music queue routes — all under /:roomId/music/
// ---------------------------------------------------------------------------

// GET /rooms/:roomId/music/queue
router.get('/:roomId/music/queue', loadRoom, (req, res) => {
  res.json(musicService.toResponse());
});

// POST /rooms/:roomId/music/queue
router.post('/:roomId/music/queue', loadRoom, async (req, res, next) => {
  try {
    const { trackId, uri } = req.body;

    if (!trackId || !uri) {
      return res.status(400).json({
        error: {
          code: 'MISSING_FIELDS',
          message: 'trackId and uri are required',
        },
      });
    }

    // Fetch track metadata from Spotify to populate title/artist.
    let trackMeta = { trackId, uri, title: '', artist: '', albumImage: null };
    try {
      const accessToken = await spotify.getValidAccessToken(req.user);
      const results = await spotify.searchTracks(accessToken, trackId);
      const found = results.find((t) => t.trackId === trackId);
      if (found) trackMeta = found;
    } catch (_) {
      // If Spotify lookup fails, store with minimal metadata.
    }

    const queue = await musicService.addTrack(trackMeta, req.user._id);

    res.status(201).json({
      message: 'Track added to queue',
      queue: queue.queue,
    });
  } catch (err) {
    next(err);
  }
});

// DELETE /rooms/:roomId/music/queue/:trackId
router.delete('/:roomId/music/queue/:trackId', loadRoom, async (req, res, next) => {
  try {
    const queue = await musicService.removeTrack(req.params.trackId);
    res.json(queue);
  } catch (err) {
    if (err.code === 'TRACK_NOT_FOUND') {
      return res.status(404).json({ error: { code: err.code, message: err.message } });
    }
    next(err);
  }
});

// PATCH /rooms/:roomId/music/queue/reorder
router.patch('/:roomId/music/queue/reorder', loadRoom, async (req, res, next) => {
  try {
    const { orderedTrackIds } = req.body;

    if (!Array.isArray(orderedTrackIds) || orderedTrackIds.length === 0) {
      return res.status(400).json({
        error: {
          code: 'INVALID_TRACK_ID',
          message: 'orderedTrackIds must be a non-empty array',
        },
      });
    }

    const queue = await musicService.reorder(orderedTrackIds);
    res.json({ message: 'Queue reordered', queue: queue.queue });
  } catch (err) {
    if (err.code === 'INVALID_TRACK_ID') {
      return res.status(400).json({ error: { code: err.code, message: err.message } });
    }
    next(err);
  }
});

// PATCH /rooms/:roomId/music/playback
router.patch('/:roomId/music/playback', loadRoom, async (req, res, next) => {
  try {
    const { action } = req.body;

    if (!action || !['play', 'pause', 'skip'].includes(action)) {
      return res.status(400).json({
        error: {
          code: 'INVALID_ACTION',
          message: 'Action must be play, pause, or skip',
        },
      });
    }

    let accessToken;
    try {
      accessToken = await spotify.getValidAccessToken(req.user);
    } catch (err) {
      return res.status(401).json({
        error: { code: err.code || 'SPOTIFY_NOT_LINKED', message: err.message },
      });
    }

    if (action === 'play') {
      const current = musicService.getCurrentTrack();
      if (!current) {
        return res.status(400).json({
          error: {
            code: 'QUEUE_EMPTY',
            message: 'No tracks in the queue to play',
          },
        });
      }
      await spotify.play(accessToken, [current.uri]);
      await musicService.setPlayback(true);
    } else if (action === 'pause') {
      await spotify.pause(accessToken);
      await musicService.setPlayback(false);
    } else {
      const queue = await musicService.skipToNext();
      if (queue.currentTrack && queue.isPlaying) {
        await spotify.play(accessToken, [queue.currentTrack.uri]);
      } else {
        await spotify.pause(accessToken);
      }
    }

    const queue = musicService.toResponse();
    res.json({
      isPlaying: queue.isPlaying,
      currentTrack: queue.currentTrack,
    });
  } catch (err) {
    if (err.code === 'SPOTIFY_PREMIUM_REQUIRED') {
      return res.status(403).json({ error: { code: err.code, message: err.message } });
    }
    if (err.code === 'SPOTIFY_NO_DEVICE') {
      return res.status(404).json({ error: { code: err.code, message: err.message } });
    }
    next(err);
  }
});

module.exports = router;
