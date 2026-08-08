const crypto = require('crypto');

const SPOTIFY_API = 'https://api.spotify.com/v1';
const SPOTIFY_ACCOUNTS = 'https://accounts.spotify.com';

// Token encryption (AES-256-GCM)
// Stored as "iv:authTag:ciphertext" — all hex-encoded.
// Key comes from SPOTIFY_TOKEN_KEY env var (64 hex chars = 32 bytes).

function getEncryptionKey() {
  const hex = process.env.SPOTIFY_TOKEN_KEY;
  if (!hex || hex.length !== 64) {
    throw new Error(
      'SPOTIFY_TOKEN_KEY must be a 64-character hex string (32 bytes)'
    );
  }
  return Buffer.from(hex, 'hex');
}

function encrypt(text) {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([
    cipher.update(text, 'utf8'),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

function decrypt(stored) {
  if (!stored) return null;
  const [ivHex, authTagHex, encryptedHex] = stored.split(':');
  if (!ivHex || !authTagHex || !encryptedHex) return null;
  const key = getEncryptionKey();
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    key,
    Buffer.from(ivHex, 'hex')
  );
  decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(encryptedHex, 'hex')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

function buildAuthUrl(state = '') {
  const params = new URLSearchParams({
    client_id: process.env.SPOTIFY_CLIENT_ID,
    response_type: 'code',
    redirect_uri: process.env.SPOTIFY_REDIRECT_URI,
    scope: [
      'streaming',
      'user-read-email',
      'user-read-private',
      'user-modify-playback-state',
      'user-read-playback-state',
    ].join(' '),
    state,
  });
  return `${SPOTIFY_ACCOUNTS}/authorize?${params.toString()}`;
}

function authHeader() {
  const credentials = Buffer.from(
    `${process.env.SPOTIFY_CLIENT_ID}:${process.env.SPOTIFY_CLIENT_SECRET}`
  ).toString('base64');
  return `Basic ${credentials}`;
}

async function exchangeCode(code) {
  const res = await fetch(`${SPOTIFY_ACCOUNTS}/api/token`, {
    method: 'POST',
    headers: {
      Authorization: authHeader(),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: process.env.SPOTIFY_REDIRECT_URI,
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    const err = new Error(
      data.error_description || 'Failed to exchange Spotify code'
    );
    err.status = res.status;
    throw err;
  }

  const profileRes = await fetch(`${SPOTIFY_API}/me`, {
    headers: { Authorization: `Bearer ${data.access_token}` },
  });
  const profile = await profileRes.json();

  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresIn: data.expires_in,
    spotifyId: profile.id,
  };
}

async function refreshAccessToken(encryptedRefreshToken) {
  const refreshToken = decrypt(encryptedRefreshToken);
  if (!refreshToken) {
    const err = new Error('No refresh token available');
    err.status = 401;
    throw err;
  }

  const res = await fetch(`${SPOTIFY_ACCOUNTS}/api/token`, {
    method: 'POST',
    headers: {
      Authorization: authHeader(),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    const err = new Error(
      data.error_description || 'Failed to refresh Spotify token'
    );
    err.status = res.status;
    throw err;
  }

  return {
    accessToken: data.access_token,
    expiresIn: data.expires_in,
  };
}

async function getValidAccessToken(user) {
  if (!user.spotifyRefreshToken) {
    const err = new Error('Spotify account not linked');
    err.code = 'SPOTIFY_NOT_LINKED';
    err.status = 401;
    throw err;
  }

  const isExpired =
    !user.spotifyTokenExpiresAt ||
    Date.now() >= user.spotifyTokenExpiresAt.getTime() - 60 * 1000;

  if (!isExpired && user.spotifyAccessToken) {
    return decrypt(user.spotifyAccessToken);
  }

  const { accessToken, expiresIn } = await refreshAccessToken(
    user.spotifyRefreshToken
  );
  const expiresAt = new Date(Date.now() + expiresIn * 1000);

  await user.updateOne({
    spotifyAccessToken: encrypt(accessToken),
    spotifyTokenExpiresAt: expiresAt,
  });

  return accessToken;
}

async function searchTracks(accessToken, query) {
  const params = new URLSearchParams({ q: query, type: 'track', limit: 10 });
  const res = await fetch(`${SPOTIFY_API}/search?${params}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  const data = await res.json();
  if (res.status === 401) {
    const err = new Error('Spotify token expired');
    err.code = 'SPOTIFY_TOKEN_EXPIRED';
    err.status = 401;
    throw err;
  }
  if (!res.ok) {
    throw new Error(data.error?.message || 'Spotify search failed');
  }

  return data.tracks.items.map((track) => ({
    trackId: track.id,
    title: track.name,
    artist: track.artists.map((a) => a.name).join(', '),
    albumImage: track.album.images[0]?.url || null,
    durationMs: track.duration_ms,
    uri: track.uri,
  }));
}

async function searchPlaylists(accessToken, query) {
  const params = new URLSearchParams({ q: query, type: 'playlist', limit: 10 });
  const res = await fetch(`${SPOTIFY_API}/search?${params}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  const data = await res.json();
  if (res.status === 401) {
    const err = new Error('Spotify token expired');
    err.code = 'SPOTIFY_TOKEN_EXPIRED';
    err.status = 401;
    throw err;
  }
  if (!res.ok) {
    throw new Error(data.error?.message || 'Spotify search failed');
  }

  return data.playlists.items.filter(Boolean).map((playlist) => ({
    playlistId: playlist.id,
    name: playlist.name,
    owner: playlist.owner?.display_name || '',
    image: playlist.images?.[0]?.url || null,
    uri: playlist.uri,
  }));
}

async function getPlaylistFull(accessToken, playlistId) {
  const metaRes = await fetch(
    `${SPOTIFY_API}/playlists/${playlistId}?fields=name,uri,images,owner(display_name)`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  const meta = await metaRes.json();
  if (!metaRes.ok) {
    const err = new Error(meta.error?.message || 'Playlist not found');
    err.code = 'PLAYLIST_NOT_FOUND';
    err.status = 404;
    throw err;
  }

  const tracks = [];
  let url = `${SPOTIFY_API}/playlists/${playlistId}/tracks?limit=100&fields=next,items(track(id,name,uri,artists(name),album(images)))`;
  while (url && tracks.length < 200) {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const data = await res.json();
    if (!res.ok) break;
    for (const item of data.items) {
      const track = item?.track;
      if (!track?.id) continue;
      tracks.push({
        trackId: track.id,
        title: track.name,
        artist: track.artists.map((a) => a.name).join(', '),
        albumImage: track.album?.images?.[0]?.url || null,
        uri: track.uri,
      });
    }
    url = data.next;
  }

  return {
    uri: meta.uri,
    name: meta.name,
    image: meta.images?.[0]?.url || null,
    owner: meta.owner?.display_name || '',
    tracks,
  };
}

async function play(accessToken, uris, deviceId, positionMs = 0) {
  const body = uris
    ? JSON.stringify({ uris, position_ms: Math.max(0, Math.round(positionMs)) })
    : undefined;
  const res = await fetch(
    `${SPOTIFY_API}/me/player/play?device_id=${deviceId}`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body,
    }
  );

  if (res.status === 403) {
    const err = new Error('Spotify Premium required for playback control');
    err.code = 'SPOTIFY_PREMIUM_REQUIRED';
    err.status = 403;
    throw err;
  }
  if (res.status === 404) {
    const err = new Error('No active Spotify device found');
    err.code = 'SPOTIFY_NO_DEVICE';
    err.status = 404;
    throw err;
  }
}

async function pause(accessToken, deviceId) {
  const res = await fetch(
    `${SPOTIFY_API}/me/player/pause?device_id=${deviceId}`,
    {
      method: 'PUT',
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (res.status === 403) {
    const err = new Error('Spotify Premium required for playback control');
    err.code = 'SPOTIFY_PREMIUM_REQUIRED';
    err.status = 403;
    throw err;
  }
}

async function skipToNext(accessToken) {
  await fetch(`${SPOTIFY_API}/me/player/next`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}` },
  });
}

async function getTrack(accessToken, trackId) {
  const res = await fetch(`${SPOTIFY_API}/tracks/${trackId}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error?.message || 'Spotify get track failed');
  }

  return {
    trackId: data.id,
    title: data.name,
    artist: data.artists.map((a) => a.name).join(', '),
    albumImage: data.album.images[0]?.url || null,
    uri: data.uri,
  };
}

module.exports = {
  encrypt,
  decrypt,
  buildAuthUrl,
  exchangeCode,
  refreshAccessToken,
  getValidAccessToken,
  searchTracks,
  searchPlaylists,
  getPlaylistFull,
  play,
  pause,
  skipToNext,
  getTrack,
};
