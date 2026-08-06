const { isValidObjectId } = require('mongoose');
const Room = require('../models/Room');
const RoomMember = require('../models/RoomMember');

function roomNotFound(res) {
  return res.status(404).json({
    error: {
      code: 'ROOM_NOT_FOUND',
      message: 'Room not found',
    },
  });
}

async function requireRoomMember(req, res, next) {
  try {
    if (!isValidObjectId(req.params.roomId)) {
      return roomNotFound(res);
    }

    const membership = await RoomMember.findOne({
      roomId: req.params.roomId,
      userId: req.user._id,
    });

    if (!membership) {
      const roomExists = await Room.exists({ _id: req.params.roomId });
      if (!roomExists) {
        return roomNotFound(res);
      }
      return res.status(403).json({
        error: {
          code: 'NOT_A_MEMBER',
          message: 'You are not a member of this room',
        },
      });
    }

    req.membership = membership;
    next();
  } catch (err) {
    next(err);
  }
}

async function requireRoomHost(req, res, next) {
  try {
    if (!isValidObjectId(req.params.roomId)) {
      return roomNotFound(res);
    }

    const membership = await RoomMember.findOne({
      roomId: req.params.roomId,
      userId: req.user._id,
      role: 'host',
    });

    if (!membership) {
      return res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'Only the host can perform this action',
        },
      });
    }

    req.membership = membership;
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = {
  requireRoomMember,
  requireRoomHost,
};
