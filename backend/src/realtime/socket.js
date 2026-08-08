const { Server } = require('socket.io');
const { isValidObjectId } = require('mongoose');
const passport = require('../config/passport');
const User = require('../models/User');
const Room = require('../models/Room');
const RoomMember = require('../models/RoomMember');
const {
  addConnection,
  removeConnection,
  getActiveUserIds,
  joinCallRoster,
  leaveCallRoster,
  getCallRoster,
} = require('./presence');
const timerService = require('./timer');
const musicService = require('./music');

function initSocket(server, sessionMiddleware) {
  const io = new Server(server, {
    cors: {
      origin: true,
      credentials: true,
    },
  });

  timerService.setIo(io);
  musicService.setIo(io);

  const wrap = (middleware) => (socket, next) =>
    middleware(socket.request, {}, next);

  io.use(wrap(sessionMiddleware));
  io.use(wrap(passport.initialize()));
  io.use(wrap(passport.session()));

  io.use((socket, next) => {
    if (socket.request.isAuthenticated && socket.request.isAuthenticated()) {
      socket.user = socket.request.user;
      return next();
    }
    return next(new Error('UNAUTHENTICATED'));
  });

  io.use(async (socket, next) => {
    try {
      const roomId = socket.handshake.query.roomId;
      if (!roomId) return next(new Error('ROOM_REQUIRED'));
      if (!isValidObjectId(roomId)) {
        return next(new Error('NOT_A_MEMBER'));
      }

      const membership = await RoomMember.findOne({
        roomId,
        userId: socket.user._id,
      });

      if (!membership) return next(new Error('NOT_A_MEMBER'));

      socket.roomId = roomId;
      socket.role = membership.role;
      next();
    } catch (err) {
      next(err);
    }
  });

  io.on('connection', async (socket) => {
    const { user, roomId } = socket;

    const broadcastCallChange = (event) => {
      io.to(roomId).emit(event, {
        userId: user._id,
        name: user.name,
        profilePhoto: user.profilePhoto ?? null,
      });
      io.to(roomId).emit('call:participants', {
        participants: getCallRoster(roomId),
      });
    };

    socket.on('call:join', () => {
      if (
        joinCallRoster(
          roomId,
          user._id,
          user.name,
          user.profilePhoto ?? null
        )
      ) {
        broadcastCallChange('call:user_joined');
      }
    });

    socket.on('call:leave', () => {
      if (leaveCallRoster(roomId, user._id)) {
        broadcastCallChange('call:user_left');
      }
    });

    await Promise.all([
      RoomMember.findOneAndUpdate(
        { roomId, userId: user._id },
        { lastVisitedAt: new Date(), isActive: true }
      ),
      Room.updateOne({ _id: roomId, isActive: false }, { isActive: true }),
    ]);

    socket.join(roomId);

    await Promise.all([
      timerService.ensureLoaded(roomId),
      musicService.ensureLoaded(roomId),
    ]);

    const justCameOnline = addConnection(roomId, user._id, socket.id);

    if (justCameOnline) {
      socket.to(roomId).emit('user:joined', {
        userId: user._id,
        name: user.name,
        username: user.username,
        profilePhoto: user.profilePhoto,
      });
    }

    const activeIds = getActiveUserIds(roomId);
    const activeUsers = await User.find(
      { _id: { $in: activeIds } },
      'name username profilePhoto'
    );
    socket.emit('room:participants', { participants: activeUsers });
    socket.emit('timer:update', timerService.toResponse(roomId));
    socket.emit('call:participants', { participants: getCallRoster(roomId) });

    socket.on('disconnect', (reason) => {
      const wentOffline = removeConnection(roomId, user._id, socket.id);
      if (wentOffline) {
        io.to(roomId).emit('user:left', { userId: user._id, name: user.name });

        if (leaveCallRoster(roomId, user._id)) {
          broadcastCallChange('call:user_left');
        }

        const remaining = getActiveUserIds(roomId);
        if (remaining.length === 0) {
          timerService.unload(roomId);
          musicService.unload(roomId).catch(() => {});
        }
      }
    });
  });

  return io;
}

module.exports = { initSocket };
