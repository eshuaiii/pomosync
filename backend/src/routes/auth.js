const express = require('express');
const passport = require('../config/passport');
const User = require('../models/User');
const { requireAuth } = require('../middleware/auth');
const {
  isValidEmail,
  validatePassword,
  passwordErrorMessage,
} = require('../utils/validation');

const router = express.Router();

// POST /auth/signup
// creates a new user account and logs them in immediately
router.post('/signup', async (req, res, next) => {
  try {
    const { username, name, email, password } = req.body;

    if (!username || !name || !email || !password) {
      return res.status(400).json({
        error: {
          code: 'MISSING_FIELDS',
          message: 'username, name, email and password are required',
        },
      });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({
        error: {
          code: 'INVALID_EMAIL',
          message: 'Please enter a valid email address',
        },
      });
    }

    const passwordCheck = validatePassword(password);
    if (!passwordCheck.valid) {
      return res.status(400).json({
        error: {
          code: 'WEAK_PASSWORD',
          message: passwordErrorMessage(passwordCheck.errors),
        },
      });
    }

    const existing = await User.findOne({
      $or: [{ email: email.toLowerCase() }, { username }],
    });
    if (existing) {
      return res.status(409).json({
        error: {
          code: 'USER_EXISTS',
          message: 'Username or email already exists',
        },
      });
    }

    const passwordHash = await User.hashPassword(password);
    const user = await User.create({
      username,
      name,
      email: email.toLowerCase(),
      passwordHash,
    });

    req.login(user, (err) => {
      if (err) return next(err);
      return res.status(201).json({ user });
    });
  } catch (err) {
    next(err);
  }
});

// POST /auth/login
// authenticates credentials and starts a session
router.post('/login', (req, res, next) => {
  passport.authenticate('local', (err, user, info) => {
    if (err) return next(err);
    if (!user) {
      return res.status(401).json({
        error: {
          code: info?.code || 'INVALID_CREDENTIALS',
          message: info?.message || 'Invalid email or password',
        },
      });
    }
    req.login(user, (loginErr) => {
      if (loginErr) return next(loginErr);
      return res.json({ user });
    });
  })(req, res, next);
});

// POST /auth/logout
// destroys the session
router.post('/logout', requireAuth, (req, res) => {
  req.logout((err) => {
    if (err) return next(err);
    req.session.destroy((destroyErr) => {
      if (destroyErr) return next(destroyErr);
      res.clearCookie('connect.sid');
      return res.json({ success: true });
    });
  });
});

// GET /auth/me
// returns the currently authenticated user, 401 if no session
router.get('/me', requireAuth, (req, res) => {
  res.json(req.user); // TODO: match return style above?
});

module.exports = router;
