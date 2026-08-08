const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { requireRoomMember } = require('../middleware/room');
const musicService = require('../realtime/music');
const { getActiveUserIds } = require('../realtime/presence');
const spotify = require('../services/spotify');

const router = express.Router({ mergeParams: true });

router.use(requireAuth);
router.use(requireRoomMember);

// GET /rooms/:roomId/music/queue
router.get('/queue', async (req, res, next) => {
  try {
    if (getActiveUserIds(req.params.roomId).length === 0) {
      await musicService.pauseIfUnattended(req.params.roomId);
    }
    const queue = await musicService.getQueue(req.params.roomId);
    res.json(queue);
  } catch (err) {
    next(err);
  }
});

// POST /rooms/:roomId/music/queue
router.post('/queue', async (req, res, next) => {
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

    let trackMeta = { trackId, uri, title: '', artist: '', albumImage: null };
    try {
      const accessToken = await spotify.getValidAccessToken(req.user);
      const results = await spotify.getTrack(accessToken, trackId);
      if (results) {
        trackMeta = results;
      }
    } catch (_) {}

    const queue = await musicService.addTrack(
      req.params.roomId,
      trackMeta,
      req.user._id
    );
    res
      .status(201)
      .json({ message: 'Track added to queue', queue: queue.queue });
  } catch (err) {
    next(err);
  }
});

// DELETE /rooms/:roomId/music/queue/:trackId
router.delete('/queue/:trackId', async (req, res, next) => {
  try {
    const queue = await musicService.removeTrack(
      req.params.roomId,
      req.params.trackId
    );
    res.json(queue);
  } catch (err) {
    if (err.code === 'TRACK_NOT_FOUND') {
      return res
        .status(404)
        .json({ error: { code: err.code, message: err.message } });
    }
    next(err);
  }
});

// PATCH /rooms/:roomId/music/queue/reorder
router.patch('/queue/reorder', async (req, res, next) => {
  try {
    const { orderedTrackIds } = req.body;

    if (!Array.isArray(orderedTrackIds) || orderedTrackIds.length === 0) {
      return res.status(400).json({
        error: {
          code: 'INVALID_TRACK_IDS',
          message: 'orderedTrackIds must be a non-empty array',
        },
      });
    }

    const queue = await musicService.reorder(
      req.params.roomId,
      orderedTrackIds
    );
    res.json({ message: 'Queue reordered', queue: queue.queue });
  } catch (err) {
    if (err.code === 'INVALID_TRACK_ID') {
      return res
        .status(400)
        .json({ error: { code: err.code, message: err.message } });
    }
    next(err);
  }
});

// PATCH /rooms/:roomId/music/playback
router.patch('/playback', async (req, res, next) => {
  try {
    const { action } = req.body;

    if (!action || !['play', 'pause', 'skip', 'playlist'].includes(action)) {
      return res.status(400).json({
        error: {
          code: 'INVALID_ACTION',
          message: 'Action must be play, pause, skip, or playlist',
        },
      });
    }

    if (action === 'playlist' && !req.body.playlistId) {
      return res.status(400).json({
        error: {
          code: 'MISSING_PLAYLIST_ID',
          message: 'playlistId is required for the playlist action',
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
      const current = await musicService.getCurrentTrack(req.params.roomId);
      if (!current) {
        return res.status(400).json({
          error: {
            code: 'QUEUE_EMPTY',
            message: 'No tracks in the queue to play',
          },
        });
      }
      await musicService.setPlayback(req.params.roomId, true);
    } else if (action === 'pause') {
      await musicService.setPlayback(req.params.roomId, false);
    } else if (action === 'playlist') {
      const playlist = await spotify.getPlaylistFull(
        accessToken,
        req.body.playlistId
      );
      if (playlist.tracks.length === 0) {
        return res.status(400).json({
          error: {
            code: 'PLAYLIST_EMPTY',
            message: 'That playlist has no playable tracks',
          },
        });
      }
      await musicService.playFromPlaylist(req.params.roomId, playlist);
    } else {
      await musicService.skipToNext(req.params.roomId, req.body.endedTrackId);
    }

    const queue = await musicService.getQueue(req.params.roomId);
    res.json({
      isPlaying: queue.isPlaying,
      currentTrack: queue.currentTrack,
      context: queue.context,
    });
  } catch (err) {
    if (err.code === 'SPOTIFY_PREMIUM_REQUIRED') {
      return res
        .status(403)
        .json({ error: { code: err.code, message: err.message } });
    }
    if (err.code === 'SPOTIFY_NO_DEVICE') {
      return res
        .status(404)
        .json({ error: { code: err.code, message: err.message } });
    }
    next(err);
  }
});

router.patch('/playback/sync', async (req, res, next) => {
  try {
    const queue = await musicService.getQueue(req.params.roomId);

    let accessToken;
    try {
      accessToken = await spotify.getValidAccessToken(req.user);
    } catch (err) {
      return res.status(401).json({
        error: { code: err.code || 'SPOTIFY_NOT_LINKED', message: err.message },
      });
    }

    if (queue.isPlaying && queue.currentTrack) {
      await spotify.play(
        accessToken,
        [queue.currentTrack.uri],
        req.body.deviceId,
        queue.positionMs
      );
    } else {
      await spotify.pause(accessToken, req.body.deviceId);
    }

    res.json({ success: true });
  } catch (err) {
    if (err.code === 'SPOTIFY_PREMIUM_REQUIRED') {
      return res
        .status(403)
        .json({ error: { code: err.code, message: err.message } });
    }
    if (err.code === 'SPOTIFY_NO_DEVICE') {
      return res
        .status(404)
        .json({ error: { code: err.code, message: err.message } });
    }
    next(err);
  }
});

module.exports = router;
