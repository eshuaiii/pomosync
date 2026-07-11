const express = require('express');
const { AccessToken, WebhookReceiver } = require('livekit-server-sdk');
const { requireAuth } = require('../middleware/auth');
const { requireRoomMember } = require('../middleware/room');

const router = express.Router({ mergeParams: true }); // mergeParams to access :roomId

// GET /audio/token
// generates a LiveKit access token for the current user
router.get('/token', requireAuth, requireRoomMember, async (req, res, next) => {
  try {
    const apiKey = process.env.LIVEKIT_API_KEY;
    const apiSecret = process.env.LIVEKIT_API_SECRET;

    if (!apiKey || !apiSecret) {
      return res.status(500).json({
        error: {
          code: 'LIVEKIT_NOT_CONFIGURED',
          message: 'Audio chat is not configured',
        },
      });
    }

    const token = new AccessToken(apiKey, apiSecret, {
      identity: req.user._id.toString(),
      name: req.user.name,
    });

    token.addGrant({
      roomJoin: true,
      room: req.params.roomId,
      canPublish: true,
      canSubscribe: true,
      canPublishData: false,
    });

    const jwt = await token.toJwt();

    res.json({
      token: jwt,
      roomId: req.params.roomId,
      livekitUrl: process.env.LIVEKIT_URL,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
