const express = require('express');
const Room = require('../models/Room');
const { requireAuth } = require('../middleware/auth');
const { rateLimit } = require('../middleware/rateLimit');
const { requireRoomMember, requireRoomHost } = require('../middleware/room');
const RoomMember = require('../models/RoomMember');
const TimerState = require('../models/TimerState');
const MusicQueue = require('../models/MusicQueue');
const Task = require('../models/Task');
const timerRoutes = require('./timer');
const musicRoutes = require('./music');
const taskRoutes = require('./tasks');
const audioRoutes = require('./audio');
const chatRoutes = require('./chat');
const ChatMessage = require('../models/ChatMessage');
const StudySession = require('../models/StudySession');

const router = express.Router();

router.use(requireAuth);

router.use('/:roomId/timer', timerRoutes);
router.use('/:roomId/music', musicRoutes);
router.use('/:roomId/tasks', taskRoutes);
router.use('/:roomId/audio', audioRoutes);
router.use('/:roomId/messages', chatRoutes);

// POST /rooms
// creates a new room, creator becomes host and first member
router.post('/', async (req, res, next) => {
  try {
    const { name } = req.body;

    const room = await Room.createWithCode({
      name: name?.trim() || Room.DEFAULT_ROOM_NAME,
      hostId: req.user._id,
    });

    await Promise.all([
      RoomMember.create({
        roomId: room._id,
        userId: req.user._id,
        role: 'host',
      }),
      TimerState.createForRoom(room._id),
      MusicQueue.createForRoom(room._id),
    ]);

    res.status(201).json({ room });
  } catch (err) {
    next(err);
  }
});

// POST /rooms/join
// join room via code. If already a member, just returns the room
router.post('/join', rateLimit(), async (req, res, next) => {
  try {
    const { code } = req.body;

    if (!code?.trim()) {
      return res.status(400).json({
        error: {
          code: 'MISSING_CODE',
          message: 'Room code is required',
        },
      });
    }

    const room = await Room.findOne({ code: code.trim().toUpperCase() });

    if (!room) {
      return res.status(404).json({
        error: {
          code: 'ROOM_NOT_FOUND',
          message: 'Room not found',
        },
      });
    }

    const membership = await RoomMember.findOne({
      roomId: room._id,
      userId: req.user._id,
    });

    if (membership) {
      await membership.updateOne({ isActive: true });
    } else {
      if (room.codeExpiresAt && room.codeExpiresAt < new Date()) {
        return res.status(404).json({
          error: {
            code: 'CODE_EXPIRED',
            message: 'This code has expired. Ask the host for the current one.',
          },
        });
      }

      const memberCount = await RoomMember.countDocuments({ roomId: room._id });
      if (memberCount >= Room.MAX_MEMBERS) {
        return res.status(403).json({
          error: {
            code: 'ROOM_FULL',
            message: `This room is full (max ${Room.MAX_MEMBERS} members)`,
          },
        });
      }
      await RoomMember.create({
        roomId: room._id,
        userId: req.user._id,
        role: 'participant',
      });

      const io = req.app.get('io');
      if (io) {
        io.to(String(room._id)).emit('room:updated', {
          memberCount: memberCount + 1,
        });
      }
    }

    res.json({ room });
  } catch (err) {
    next(err);
  }
});

// POST /rooms/:roomId/code
// Rotate the join code immediately (host only)
router.post('/:roomId/code', requireRoomHost, async (req, res, next) => {
  try {
    const room = await Room.rotateCode(req.params.roomId);
    if (!room) {
      return res.status(404).json({
        error: { code: 'ROOM_NOT_FOUND', message: 'Room not found' },
      });
    }

    const io = req.app.get('io');
    if (io) {
      io.to(req.params.roomId).emit('room:updated', {
        code: room.code,
        codeExpiresAt: room.codeExpiresAt,
      });
    }

    res.json({ code: room.code, codeExpiresAt: room.codeExpiresAt });
  } catch (err) {
    next(err);
  }
});

// DELETE /rooms/:roomId/members/:userId
// Remove a member from the room (host only)
router.delete('/:roomId/members/:userId', requireRoomHost, async (req, res, next) => {
  try {
    if (String(req.user._id) === req.params.userId) {
      return res.status(400).json({
        error: {
          code: 'CANNOT_KICK_SELF',
          message: 'You cannot remove yourself. Leave or end the room instead.',
        },
      });
    }

    const removed = await RoomMember.findOneAndDelete({
      roomId: req.params.roomId,
      userId: req.params.userId,
    });

    if (!removed) {
      return res.status(404).json({
        error: {
          code: 'MEMBER_NOT_FOUND',
          message: 'That user is not a member of this room',
        },
      });
    }

    const io = req.app.get('io');
    if (io) {
      const sockets = await io.in(req.params.roomId).fetchSockets();
      for (const socket of sockets) {
        if (String(socket.user?._id) === req.params.userId) {
          socket.emit('room:kicked', { roomId: req.params.roomId });
          socket.disconnect(true);
        }
      }

      const memberCount = await RoomMember.countDocuments({
        roomId: req.params.roomId,
      });
      io.to(req.params.roomId).emit('room:updated', { memberCount });
    }

    res.json({ message: 'Member removed' });
  } catch (err) {
    next(err);
  }
});

// PATCH /rooms/:roomId
// Update room settings (host only)
router.patch('/:roomId', requireRoomHost, async (req, res, next) => {
  try {
    const { name, settings } = req.body;
    const update = {};
    if (name) update.name = name.trim();
    if (settings) {
      for (const [key, value] of Object.entries(settings)) {
        update[`settings.${key}`] = value;
      }
    }

    const room = await Room.findOneAndUpdate(
      { _id: req.params.roomId },
      { $set: update },
      { new: true }
    );

    const io = req.app.get('io');
    if (io && room) {
      io.to(req.params.roomId).emit('room:updated', {
        name: room.name,
        settings: room.settings,
      });
    }

    res.json({ room });
  } catch (err) {
    next(err);
  }
});

// POST /rooms/:roomId/leave
// Leave room (host can leave, but must transfer host or close room)
// If last member, room becomes inactive
router.post('/:roomId/leave', requireRoomMember, async (req, res, next) => {
  try {
    const otherActiveMember = await RoomMember.findOne({
      roomId: req.params.roomId,
      userId: { $ne: req.user._id },
      isActive: true,
    });

    if (req.membership.role === 'host' && otherActiveMember) {
      return res.status(400).json({
        error: {
          code: 'TRANSFER_HOST_FIRST',
          message:
            'Host cannot leave the room without transferring host or closing the room',
        },
      });
    }

    await req.membership.updateOne({
      isActive: false,
      lastVisitedAt: new Date(),
    });

    if (!otherActiveMember) {
      await Room.findByIdAndUpdate(req.params.roomId, { isActive: false });
    }

    res.json({ message: 'Left room successfully' });
  } catch (err) {
    next(err);
  }
});

// DELETE /rooms/:roomId
// Permanently delete a room (host only)
router.delete('/:roomId', requireRoomHost, async (req, res, next) => {
  try {
    await Promise.all([
      Room.findByIdAndDelete(req.params.roomId),
      RoomMember.deleteMany({ roomId: req.params.roomId }),
      TimerState.deleteMany({ roomId: req.params.roomId }),
      MusicQueue.deleteMany({ roomId: req.params.roomId }),
      Task.deleteMany({ roomId: req.params.roomId }),
      ChatMessage.deleteMany({ roomId: req.params.roomId }),
      StudySession.deleteMany({ roomId: req.params.roomId }),
    ]);

    const io = req.app.get('io');
    if (io) {
      io.to(req.params.roomId).emit('room:deleted', {
        roomId: req.params.roomId,
      });
    }

    res.json({ message: 'Room deleted successfully' });
  } catch (err) {
    next(err);
  }
});

// PATCH /rooms/:roomId/host
// Transfer host to another member (host only)
router.patch('/:roomId/host', requireRoomHost, async (req, res, next) => {
  try {
    const { newHostId } = req.body;

    if (!newHostId) {
      return res.status(400).json({
        error: {
          code: 'MISSING_NEW_HOST_ID',
          message: 'newHostId is required',
        },
      });
    }

    const newHostMembership = await RoomMember.findOne({
      roomId: req.params.roomId,
      userId: newHostId,
    });

    if (!newHostMembership) {
      return res.status(404).json({
        error: {
          code: 'NEW_HOST_NOT_FOUND',
          message: 'The specified new host is not a member of this room',
        },
      });
    }

    await Promise.all([
      RoomMember.findByIdAndUpdate(req.membership._id, {
        role: 'participant',
      }),
      RoomMember.findByIdAndUpdate(newHostMembership._id, { role: 'host' }),
      Room.findByIdAndUpdate(req.params.roomId, { hostId: newHostId }),
    ]);

    const io = req.app.get('io');
    if (io) {
      io.to(req.params.roomId).emit('room:host_transferred', {
        newHostId,
        previousHostId: req.user._id,
      });
    }

    res.json({ message: 'Host transferred successfully' });
  } catch (err) {
    next(err);
  }
});

// GET /rooms
// returns all rooms the user is a member of
router.get('/', async (req, res, next) => {
  try {
    const memberships = await RoomMember.find({ userId: req.user._id })
      .populate({
        path: 'roomId',
        populate: { path: 'hostId', select: 'name username' },
      })
      .sort({ lastVisitedAt: -1, createdAt: -1 });

    const roomIds = memberships.filter((m) => m.roomId).map((m) => m.roomId._id);
    const activeCounts = await RoomMember.aggregate([
      { $match: { roomId: { $in: roomIds }, isActive: true } },
      { $group: { _id: '$roomId', count: { $sum: 1 } } },
    ]);
    const countByRoom = new Map(
      activeCounts.map((c) => [String(c._id), c.count])
    );

    const rooms = memberships
      .filter((m) => m.roomId)
      .map((m) => ({
        ...m.roomId.toJSON(),
        role: m.role,
        joinedAt: m.createdAt,
        activeParticipants: countByRoom.get(String(m.roomId._id)) ?? 0,
      }));

    res.json({ rooms });
  } catch (err) {
    next(err);
  }
});

// GET /rooms/:roomId
// room details, online participants, and timer state
router.get('/:roomId', requireRoomMember, async (req, res, next) => {
  try {
    let room = await Room.findById(req.params.roomId).populate(
      'hostId',
      'name username'
    );

    if (!room) {
      return res.status(404).json({
        error: {
          code: 'ROOM_NOT_FOUND',
          message: 'Room not found',
        },
      });
    }

    if (room.codeExpiresAt && room.codeExpiresAt < new Date()) {
      const rotated = await Room.rotateCode(room._id, true);
      room = await Room.findById(req.params.roomId).populate(
        'hostId',
        'name username'
      );
      if (rotated) {
        const io = req.app.get('io');
        if (io) {
          io.to(req.params.roomId).emit('room:updated', {
            code: room.code,
            codeExpiresAt: room.codeExpiresAt,
          });
        }
      }
    }

    const members = await RoomMember.find({ roomId: room._id }).populate(
      'userId',
      'name username profilePhoto'
    );

    res.json({
      room,
      members: members.map((m) => ({
        ...m.userId.toJSON(),
        role: m.role,
        joinedAt: m.createdAt,
        isActive: m.isActive,
      })),
      role: req.membership.role,
      maxMembers: Room.MAX_MEMBERS,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
