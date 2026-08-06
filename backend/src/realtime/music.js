const MusicQueue = require('../models/MusicQueue');

let io = null;

// per-room in-memory state
const roomQueues = new Map();

function setIo(ioInstance) {
  io = ioInstance;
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

function toResponse(roomId) {
  const state = roomQueues.get(roomId);
  if (!state) return null;

  const current =
    state.currentIndex >= 0 && state.currentIndex < state.tracks.length
      ? state.tracks[state.currentIndex]
      : null;

  return {
    roomId,
    currentTrack: current
      ? {
          trackId: current.trackId,
          title: current.title,
          artist: current.artist,
          albumImage: current.albumImage ?? null,
          uri: current.uri,
          addedBy: current.addedBy,
          addedAt: current.addedAt,
        }
      : null,
    isPlaying: state.isPlaying,
    queue: state.tracks
      .filter((_, i) => i !== state.currentIndex)
      .map((t) => ({
        trackId: t.trackId,
        title: t.title,
        artist: t.artist,
        albumImage: t.albumImage ?? null,
        uri: t.uri,
        addedBy: t.addedBy,
        addedAt: t.addedAt,
      })),
    updatedAt: new Date().toISOString(),
  };
}

async function persist(roomId) {
  const state = roomQueues.get(roomId);
  if (!state) return;

  await MusicQueue.findOneAndUpdate(
    { roomId },
    {
      tracks: state.tracks,
      currentIndex: state.currentIndex,
      isPlaying: state.isPlaying,
    }
  );
}

function broadcast(roomId, event) {
  if (io) {
    io.to(roomId).emit(event, toResponse(roomId));
  }
}

async function ensureLoaded(roomId) {
  if (roomQueues.has(roomId)) return;

  const doc = await MusicQueue.findOne({ roomId });

  roomQueues.set(roomId, {
    tracks: doc ? doc.tracks.map(toTrackObject) : [],
    currentIndex: doc ? doc.currentIndex : -1,
    isPlaying: doc ? doc.isPlaying : false,
  });
}

function unload(roomId) {
  roomQueues.delete(roomId);
}

async function getQueue(roomId) {
  await ensureLoaded(roomId);
  return toResponse(roomId);
}

function getCurrentTrack(roomId) {
  const state = roomQueues.get(roomId);
  if (!state) return null;

  if (state.currentIndex >= 0 && state.currentIndex < state.tracks.length) {
    return state.tracks[state.currentIndex];
  }
  return null;
}

async function addTrack(roomId, track, userId) {
  await ensureLoaded(roomId);
  const state = roomQueues.get(roomId);
  if (!state) throw new Error('Queue state not found for room ' + roomId);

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

  await persist(roomId);
  broadcast(roomId, 'music:track_added');
  return toResponse(roomId);
}

async function removeTrack(roomId, trackId) {
  await ensureLoaded(roomId);
  const state = roomQueues.get(roomId);
  if (!state) throw new Error('Queue state not found for room ' + roomId);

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

  await persist(roomId);
  broadcast(roomId, 'music:track_removed');
  return toResponse(roomId);
}

async function reorder(roomId, orderedTrackIds) {
  await ensureLoaded(roomId);
  const state = roomQueues.get(roomId);
  if (!state) throw new Error('Queue state not found for room ' + roomId);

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

  await persist(roomId);
  broadcast(roomId, 'music:queue_updated');
  return toResponse(roomId);
}

async function setPlayback(roomId, isPlaying) {
  await ensureLoaded(roomId);
  const state = roomQueues.get(roomId);
  if (!state) throw new Error('Queue state not found for room ' + roomId);

  state.isPlaying = isPlaying;
  await persist(roomId);
  broadcast(roomId, 'music:playback_updated');
  return toResponse(roomId);
}

async function skipToNext(roomId, endedTrackId) {
  await ensureLoaded(roomId);
  const state = roomQueues.get(roomId);
  if (!state) throw new Error('Queue state not found for room ' + roomId);

  if (endedTrackId) {
    const current =
      state.currentIndex >= 0 ? state.tracks[state.currentIndex] : null;
    if (!current || current.trackId !== endedTrackId) {
      return toResponse(roomId);
    }
  }

  if (state.currentIndex >= 0 && state.currentIndex < state.tracks.length) {
    state.tracks.splice(state.currentIndex, 1);
  }

  if (state.tracks.length === 0) {
    state.currentIndex = -1;
    state.isPlaying = false;
  } else {
    state.currentIndex = 0;
    state.isPlaying = true;
  }

  await persist(roomId);

  broadcast(roomId, 'music:playback_updated');
  broadcast(roomId, 'music:queue_updated');

  return toResponse(roomId);
}

function reset() {
  roomQueues.clear();
}

module.exports = {
  setIo,
  getQueue,
  getCurrentTrack,
  addTrack,
  removeTrack,
  reorder,
  setPlayback,
  skipToNext,
  ensureLoaded,
  unload,
  toResponse,
  reset,
};
