const express = require('express');
const { requireAuth } = require('../middleware/auth');
const spotify = require('../services/spotify');

const router = express.Router();

router.use(requireAuth);

function isConfigured() {
  return (
    process.env.SPOTIFY_CLIENT_ID &&
    process.env.SPOTIFY_CLIENT_SECRET &&
    process.env.SPOTIFY_REDIRECT_URI
  );
}

// GET /spotify/login
router.get('/login', (req, res) => {
  if (!isConfigured()) {
    return res.status(500).json({
      error: {
        code: 'SPOTIFY_NOT_CONFIGURED',
        message: 'Spotify integration is not configured on this server',
      },
    });
  }

  const returnTo = req.query.returnTo || '/';
  const url = spotify.buildAuthUrl(returnTo);

  res.json({ redirectUrl: url });
});

// GET /spotify/callback?code=AUTH_CODE
router.get('/callback', async (req, res, next) => {
  try {
    const { code, error, state } = req.query;

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

    let returnTo = state || '/';

    if (!returnTo.startsWith('/') || returnTo.startsWith('//')) {
      returnTo = '/';
    }

    if (error) {
      return res.redirect(
        `${frontendUrl}${returnTo}?spotify=error&reason=${encodeURIComponent(error)}`
      );
    }

    if (!code) {
      return res.redirect(`${frontendUrl}${returnTo}?spotify=error&reason=missing_code`);
    }

    let tokens;
    try {
      tokens = await spotify.exchangeCode(code);
    } catch (err) {
      console.error('Spotify code exchange failed:', err.message);
      return res.redirect(
        `${frontendUrl}${returnTo}?spotify=error&reason=link_failed`
      );
    }
    const { accessToken, refreshToken, expiresIn } = tokens;

    const expiresAt = new Date(Date.now() + expiresIn * 1000);

    await req.user.updateOne({
      spotifyAccessToken: spotify.encrypt(accessToken),
      spotifyRefreshToken: spotify.encrypt(refreshToken),
      spotifyTokenExpiresAt: expiresAt,
    });
    res.redirect(`${frontendUrl}${returnTo}?spotify=linked`);
  } catch (err) {
    next(err);
  }
});

// POST /spotify/refresh
router.post('/refresh', async (req, res, next) => {
  try {
    if (!req.user.spotifyRefreshToken) {
      return res.status(401).json({
        error: {
          code: 'SPOTIFY_NOT_LINKED',
          message: 'Spotify account is not linked',
        },
      });
    }

    const accessToken = await spotify.getValidAccessToken(req.user);
    const fresh = await require('../models/User')
      .findById(req.user._id)
      .select('spotifyTokenExpiresAt');
    const expiresIn = fresh?.spotifyTokenExpiresAt
      ? Math.max(
          60,
          Math.floor((fresh.spotifyTokenExpiresAt.getTime() - Date.now()) / 1000)
        )
      : 3600;

    res.json({ accessToken, expiresIn });
  } catch (err) {
    next(err);
  }
});

// GET /spotify/search?q=SEARCH_TERM
router.get('/search', async (req, res, next) => {
  try {
    const { q } = req.query;

    if (!q || !q.trim()) {
      return res.status(400).json({
        error: {
          code: 'MISSING_QUERY',
          message: 'Search query is required',
        },
      });
    }

    const accessToken = await spotify.getValidAccessToken(req.user);
    const results = await spotify.searchTracks(accessToken, q.trim());

    res.json({ query: q.trim(), results });
  } catch (err) {
    if (err.code === 'SPOTIFY_NOT_LINKED') {
      return res
        .status(401)
        .json({ error: { code: err.code, message: err.message } });
    }
    if (err.code === 'SPOTIFY_TOKEN_EXPIRED') {
      return res
        .status(401)
        .json({ error: { code: err.code, message: err.message } });
    }
    next(err);
  }
});

// GET /spotify/playlists?q=SEARCH_TERM
router.get('/playlists', async (req, res, next) => {
  try {
    const { q } = req.query;

    if (!q || !q.trim()) {
      return res.status(400).json({
        error: {
          code: 'MISSING_QUERY',
          message: 'Search query is required',
        },
      });
    }

    const accessToken = await spotify.getValidAccessToken(req.user);
    const results = await spotify.searchPlaylists(accessToken, q.trim());

    res.json({ query: q.trim(), results });
  } catch (err) {
    if (err.code === 'SPOTIFY_NOT_LINKED') {
      return res
        .status(401)
        .json({ error: { code: err.code, message: err.message } });
    }
    if (err.code === 'SPOTIFY_TOKEN_EXPIRED') {
      return res
        .status(401)
        .json({ error: { code: err.code, message: err.message } });
    }
    next(err);
  }
});

module.exports = router;
