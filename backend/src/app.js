require('dotenv').config();
const http = require('http');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const session = require('express-session');
const { MongoStore } = require('connect-mongo');
const passport = require('./config/passport');
const { initSocket } = require('./realtime/socket');

const authRoutes = require('./routes/auth');
const taskRoutes = require('./routes/tasks');
const roomRoutes = require('./routes/rooms');
const audioRoutes = require('./routes/audio');
const spotifyRoutes = require('./routes/spotify');
const Room = require('./models/Room');
const timerService = require('./realtime/timer');
const musicService = require('./realtime/music');

function createApp(mongoUri) {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
      credentials: true,
    })
  );
  app.use(morgan('dev'));
  app.use(express.json());

  const sessionMiddleware = session({
    secret: process.env.SESSION_SECRET || 'test-secret',
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({ mongoUrl: mongoUri }),
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 1000 * 60 * 60 * 24 * 7,
    },
  });

  app.use(sessionMiddleware);
  app.use(passport.initialize());
  app.use(passport.session());

  app.get('/', (req, res) => {
    res.send('Hello World!');
  });

  app.use('/auth', authRoutes);
  app.use('/tasks', taskRoutes);
  app.use('/rooms', roomRoutes);
  app.use('/audio', audioRoutes);
  app.use('/spotify', spotifyRoutes);

  app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).send('Something went wrong!');
  });

  return { app, sessionMiddleware };
}

async function startServer(app, sessionMiddleware, port) {
  const server = http.createServer(app);
  const io = initSocket(server, sessionMiddleware);
  app.set('io', io);

  await Room.ensureDefault();
  await timerService.init(io);
  await musicService.init(io);

  return new Promise((resolve) => {
    server.listen(port, () => resolve(server));
  });
}

module.exports = { createApp, startServer };
