const express = require('express');
const { AccessToken, WebhookReceiver } = require('livekit-server-sdk');
const { requireAuth } = require('../middleware/auth');
const { MVP_ROOM_ID } = require('../realtime/room');

const router = express.Router();

// GET /audio/token
// generates a LiveKit access token for the current user
// TODO: scope to roomId
router.get('/token', requireAuth, async (req, res, next) => {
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
      room: MVP_ROOM_ID,
      canPublish: true,
      canSubscribe: true,
      canPublishData: false,
    });

    const jwt = await token.toJwt();

    res.json({
      token: jwt,
      roomId: MVP_ROOM_ID,
      livekitUrl: process.env.LIVEKIT_URL,
    });
  } catch (err) {
    next(err);
  }
});

// TODO: removing for MVP
// POST /audio/webhook
// receives LiveKit events and broadcasts to room participants
// router.post(
//   '/webhook',
//   express.raw({ type: 'application/webhook+json' }),
//   async (req, res, next) => {
//     try {
//       const receiver = new WebhookReceiver(
//         process.env.LIVEKIT_API_KEY,
//         process.env.LIVEKIT_API_SECRET
//       );

//       const event = await receiver.receive(
//         req.body.toString(),
//         req.headers['authorization']
//       );

//       const io = req.app.get('io');

//       switch (event.event) {
//         case 'room_started':
//             console.log(`LiveKit room started: ${event.room.name}`);
//             break;
//         case 'participant_joined':
//           if (io) {
//             io.to(MVP_ROOM_ID).emit('audio:participant_joined', {
//               userId: event.participant.identity,
//               name: event.participant.name,
//               isMuted: false,
//             });
//           }
//           break;
//         case 'participant_left':
//           if (io) {
//             io.to(MVP_ROOM_ID).emit('audio:participant_left', {
//               userId: event.participant.identity,
//             });
//           }
//           break;
//         case 'track_muted':
//           if (io) {
//             io.to(MVP_ROOM_ID).emit('audio:state_changed', {
//               userId: event.participant.identity,
//               isMuted: true,
//             });
//           }
//           break;
//         case 'track_unmuted':
//           if (io) {
//             io.to(MVP_ROOM_ID).emit('audio:state_changed', {
//               userId: event.participant.identity,
//               isMuted: false,
//             });
//           }
//       }
//       res.status(200).json({});
//     } catch (err) {
//       console.log('Error processing LiveKit webhook:', err);
//       res.status(400).json({});
//     }
//   }
// );

module.exports = router;
