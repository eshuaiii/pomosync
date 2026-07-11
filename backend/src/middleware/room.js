const RoomMember = require('../models/RoomMember');

async function requireRoomMember(req, res, next) {
  try {
    const membership = await RoomMember.findOne({
      roomId: req.params.roomId,
      userId: req.user._id,
    });

    if (!membership) {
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
