const { Server } = require('socket.io');
const passport = require('../config/passport');
const User = require('../models/User');
const {
  addConnection,
  removeConnection,
  getActiveUserIds,
} = require('./presence');
const timerService = require('./timer');
const { MVP_ROOM_ID } = require('./room');

function initSocket(server, sessionMiddleware) {
  const io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
      credentials: true,
    },
  });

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

  io.on('connection', async (socket) => {
    const user = socket.user;
    socket.join(MVP_ROOM_ID);

    const justCameOnline = addConnection(user._id, socket.id);

    if (justCameOnline) {
      socket.to(MVP_ROOM_ID).emit('user:joined', {
        userId: user._id,
        name: user.name,
        username: user.username,
        profilePhoto: user.profilePhoto,
      });
    }

    const activeIds = getActiveUserIds();
    const activeUsers = await User.find(
      { _id: { $in: activeIds } },
      'name username profilePhoto'
    );
    socket.emit('room:participants', { participants: activeUsers });
    socket.emit('timer:update', timerService.toResponse());

    socket.on('disconnect', (reason) => {
      const wentOffline = removeConnection(user._id, socket.id);
      if (wentOffline) {
        io.to(MVP_ROOM_ID).emit('user:left', { userId: user._id });
      }
    });
  });

  return io;
}

module.exports = { initSocket };
