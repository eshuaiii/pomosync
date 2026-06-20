const MusicQueue = require('../models/MusicQueue');
const { MVP_ROOM_ID } = require('./room');

// In-memory queue state for the single MVP room.
let io = null;
let state = null;

async function init(ioInstance) {
  io = ioInstance;
  await reload();
}

async function reload() {
  const doc = await MusicQueue.ensureDefault(MVP_ROOM_ID);
  state = {
    roomId: doc.roomId,
    tracks: doc.tracks.map(toTrackObject),
    currentIndex: doc.currentIndex,
    isPlaying: doc.isPlaying,
  };
}

function toTrackObject(t) {
  return {
    trackId: t.trackId,
    title: t.title,
    artist: t.artist,
    albumImage: t.albumImage,
    uri: t.uri,
    addedBy: t.addedBy.toString(),
    addedAt: t.addedAt instanceof Date ? t.addedAt.toISOString() : t.addedAt,
  };
}

function toResponse() {
  const current =
    state.currentIndex >= 0 && state.currentIndex < state.tracks.length
      ? state.tracks[state.currentIndex]
      : null;

  return {
    roomId: state.roomId,
    currentTrack: current
      ? {
          trackId: current.trackId,
          title: current.title,
          artist: current.artist,
          uri: current.uri,
        }
      : null,
    isPlaying: state.isPlaying,
    queue: state.tracks
      .filter((_, i) => i !== state.currentIndex)
      .map((t) => ({
        trackId: t.trackId,
        title: t.title,
        artist: t.artist,
        addedBy: t.addedBy,
        addedAt: t.addedAt,
      })),
    updatedAt: new Date().toISOString(),
  };
}

async function persist() {
  await MusicQueue.findOneAndUpdate(
    { roomId: MVP_ROOM_ID },
    {
      tracks: state.tracks,
      currentIndex: state.currentIndex,
      isPlaying: state.isPlaying,
    }
  );
}

function broadcast(event) {
  if (io) {
    io.to(MVP_ROOM_ID).emit(event, toResponse());
  }
}

async function addTrack(track, userId) {
  state.tracks.push({
    trackId: track.trackId,
    title: track.title,
    artist: track.artist,
    albumImage: track.albumImage || null,
    uri: track.uri,
    addedBy: userId.toString(),
    addedAt: new Date().toISOString(),
  });

  if (state.currentIndex === -1) {
    state.currentIndex = 0;
  }

  await persist();
  broadcast('music:track_added');
  return toResponse();
}

async function removeTrack(trackId) {
  const idx = state.tracks.findIndex((t) => t.trackId === trackId);
  if (idx === -1) {
    const err = new Error('Track not found in queue');
    err.code = 'TRACK_NOT_FOUND';
    throw err;
  }

  state.tracks.splice(idx, 1);

  if (state.tracks.length === 0) {
    state.currentIndex = -1;
    state.isPlaying = false;
  } else if (idx < state.currentIndex) {
    state.currentIndex -= 1;
  } else if (idx === state.currentIndex) {
    state.currentIndex = Math.min(state.currentIndex, state.tracks.length - 1);
  }

  await persist();
  broadcast('music:track_removed');
  return toResponse();
}

async function reorder(orderedTrackIds) {
  const existing = new Set(state.tracks.map((t) => t.trackId));
  const incoming = new Set(orderedTrackIds);

  for (const id of orderedTrackIds) {
    if (!existing.has(id)) {
      const err = new Error(`Track not found: ${id}`);
      err.code = 'INVALID_TRACK_ID';
      throw err;
    }
  }
  if (incoming.size !== existing.size) {
    const err = new Error(
      'orderedTrackIds must include every track exactly once'
    );
    err.code = 'INVALID_TRACK_ID';
    throw err;
  }

  const currentTrackId =
    state.currentIndex >= 0 ? state.tracks[state.currentIndex]?.trackId : null;

  const trackMap = new Map(state.tracks.map((t) => [t.trackId, t]));
  state.tracks = orderedTrackIds.map((id) => trackMap.get(id));

  if (currentTrackId) {
    state.currentIndex = state.tracks.findIndex(
      (t) => t.trackId === currentTrackId
    );
  }

  await persist();
  broadcast('music:queue_updated');
  return toResponse();
}

async function setPlayback(isPlaying) {
  state.isPlaying = isPlaying;
  await persist();
  broadcast('music:playback_updated');
  return toResponse();
}

function getCurrentTrack() {
  if (state.currentIndex >= 0 && state.currentIndex < state.tracks.length) {
    return state.tracks[state.currentIndex];
  }
  return null;
}

async function skipToNext() {
  if (state.tracks.length === 0) {
    state.currentIndex = -1;
    state.isPlaying = false;
  } else if (state.currentIndex < state.tracks.length - 1) {
    state.currentIndex += 1;
    state.isPlaying = true;
  } else {
    state.isPlaying = false;
  }

  await persist();
  broadcast('music:playback_updated');
  return toResponse();
}

module.exports = {
  init,
  reload,
  toResponse,
  getCurrentTrack,
  addTrack,
  removeTrack,
  reorder,
  setPlayback,
  skipToNext,
};
