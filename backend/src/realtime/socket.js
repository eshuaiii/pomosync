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
  scheduleOffline,
  cancelPendingOffline,
  hasPendingOffline,
} = require('./presence');
const timerService = require('./timer');
const musicService = require('./music');

// Keeps the invariant that the host is present whenever anyone is: hands the
// role to the longest-standing present member when the current host is gone.
// A host inside the offline grace window counts as present (mid-refresh).
async function transferHostIfAbsent(io, roomId) {
  const present = getActiveUserIds(roomId);
  if (present.length === 0) return;

  const room = await Room.findById(roomId);
  if (!room) return;

  const hostId = room.hostId ? String(room.hostId) : null;
  if (
    hostId &&
    (present.includes(hostId) || hasPendingOffline(roomId, hostId))
  ) {
    return;
  }

  const successor = await RoomMember.findOne({
    roomId,
    userId: { $in: present },
  }).sort({ createdAt: 1 });
  if (!successor || String(successor.userId) === hostId) return;

  await Promise.all([
    hostId
      ? RoomMember.updateOne({ roomId, userId: hostId }, { role: 'participant' })
      : Promise.resolve(),
    RoomMember.updateOne({ _id: successor._id }, { role: 'host' }),
    Room.findByIdAndUpdate(roomId, { hostId: successor.userId }),
  ]);

  io.to(roomId).emit('room:host_transferred', {
    newHostId: successor.userId,
    previousHostId: hostId,
  });
}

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

    const justCameOnline = addConnection(roomId, user._id, socket.id);
    const wasReconnect = cancelPendingOffline(roomId, user._id);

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

    socket.on('disconnect', (reason) => {
      const wentOffline = removeConnection(roomId, user._id, socket.id);
      if (wentOffline) {
        scheduleOffline(roomId, user._id, async () => {
          io.to(roomId).emit('user:left', {
            userId: user._id,
            name: user.name,
          });

          if (leaveCallRoster(roomId, user._id)) {
            broadcastCallChange('call:user_left');
          }

          const remaining = getActiveUserIds(roomId);
          if (remaining.length === 0) {
            timerService.unload(roomId);
            musicService.unload(roomId).catch(() => {});
            return;
          }

          try {
            await transferHostIfAbsent(io, roomId);
          } catch (err) {
            console.error('host auto-transfer failed:', err);
          }
        });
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

    if (justCameOnline && !wasReconnect) {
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

    transferHostIfAbsent(io, roomId).catch((err) =>
      console.error('host auto-transfer failed:', err)
    );

  });

  return io;
}

module.exports = { initSocket };
