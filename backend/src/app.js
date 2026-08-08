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
const roomRoutes = require('./routes/rooms');
const spotifyRoutes = require('./routes/spotify');
const userRoutes = require('./routes/users');
const leaderboardRoutes = require('./routes/leaderboard');

function createApp(mongoUri) {
  const app = express();

  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin: true,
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
      secure: 'auto',
      sameSite: 'lax',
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
  app.use('/rooms', roomRoutes);
  app.use('/spotify', spotifyRoutes);
  app.use('/users', userRoutes);
  app.use('/leaderboard', leaderboardRoutes);

  app.use((req, res) => {
    res.status(404).json({
      error: { code: 'NOT_FOUND', message: 'Route not found' },
    });
  });

  app.use((err, req, res, next) => {
    if (err.status && err.code) {
      return res.status(err.status).json({
        error: { code: err.code, message: err.message },
      });
    }
    console.error(err.stack);
    res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' },
    });
  });

  return { app, sessionMiddleware };
}

async function startServer(app, sessionMiddleware, port) {
  const server = http.createServer(app);
  const io = initSocket(server, sessionMiddleware);
  app.set('io', io);

  return new Promise((resolve) => {
    server.listen(port, () => resolve(server));
  });
}

module.exports = { createApp, startServer };
