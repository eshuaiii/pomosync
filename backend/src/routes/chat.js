const express = require('express');
const ChatMessage = require('../models/ChatMessage');
const { requireAuth } = require('../middleware/auth');
const { requireRoomMember } = require('../middleware/room');

const router = express.Router({ mergeParams: true }); // mergeParams to access :roomId

const HISTORY_LIMIT = 50;

router.use(requireAuth);
router.use(requireRoomMember);

// Serialize a message for the wire. `author` may be the current user (on POST)
// or the populated userId document (on GET).
function serializeMessage(doc, author) {
  const u = author || doc.userId || {};
  return {
    messageId: doc._id,
    roomId: doc.roomId,
    user: {
      userId: u._id || u,
      name: u.name ?? null,
      username: u.username ?? null,
      profilePhoto: u.profilePhoto ?? null,
    },
    body: doc.body,
    createdAt: doc.createdAt,
  };
}

// POST /rooms/:roomId/messages
// sends a chat message; broadcasts chat:message to everyone in the room
router.post('/', async (req, res, next) => {
  try {
    const { body } = req.body;
    const trimmed = typeof body === 'string' ? body.trim() : '';

    if (!trimmed) {
      return res.status(400).json({
        error: {
          code: 'MISSING_BODY',
          message: 'Message body is required',
        },
      });
    }

    if (trimmed.length > ChatMessage.MAX_MESSAGE_LENGTH) {
      return res.status(400).json({
        error: {
          code: 'MESSAGE_TOO_LONG',
          message: `Message must be at most ${ChatMessage.MAX_MESSAGE_LENGTH} characters`,
        },
      });
    }

    const message = await ChatMessage.create({
      roomId: req.params.roomId,
      userId: req.user._id,
      body: trimmed,
    });

    const payload = serializeMessage(message, req.user);

    const io = req.app.get('io');
    if (io) {
      io.to(req.params.roomId).emit('chat:message', payload);
    }

    res.status(201).json({ message: payload });
  } catch (err) {
    next(err);
  }
});

// GET /rooms/:roomId/messages
// recent chat history for the room, in chronological order
router.get('/', async (req, res, next) => {
  try {
    const docs = await ChatMessage.find({ roomId: req.params.roomId })
      .sort({ createdAt: -1 })
      .limit(HISTORY_LIMIT)
      .populate('userId', 'name username profilePhoto');

    const messages = docs.reverse().map((doc) => serializeMessage(doc));
    res.json({ messages });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
