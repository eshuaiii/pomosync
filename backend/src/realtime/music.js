const MusicQueue = require('../models/MusicQueue');

let io = null;

// Map<roomId, queue state> (see ensureLoaded for the shape)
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

function currentPositionMs(state) {
  const base = state.positionMs ?? 0;
  if (state.isPlaying && state.playingSince) {
    return base + (Date.now() - state.playingSince);
  }
  return base;
}

function resetPosition(state) {
  state.positionMs = 0;
  state.playingSince = state.isPlaying ? Date.now() : null;
}

function currentOf(state) {
  if (state.playingSource === 'context' && state.context) {
    const pos = state.context.index - 1;
    return pos >= 0 && pos < state.context.tracks.length
      ? state.context.tracks[pos]
      : null;
  }
  return state.currentIndex >= 0 && state.currentIndex < state.tracks.length
    ? state.tracks[state.currentIndex]
    : null;
}

function toResponse(roomId) {
  const state = roomQueues.get(roomId);
  if (!state) return null;

  const current = currentOf(state);

  return {
    roomId,
    currentTrack: current
      ? {
          trackId: current.trackId,
          title: current.title,
          artist: current.artist,
          albumImage: current.albumImage ?? null,
          uri: current.uri,
          addedBy: current.addedBy ?? null,
          addedAt: current.addedAt ?? null,
        }
      : null,
    isPlaying: state.isPlaying,
    queue: state.tracks
      .filter(
        (_, i) => !(state.playingSource === 'queue' && i === state.currentIndex)
      )
      .map((t) => ({
        trackId: t.trackId,
        title: t.title,
        artist: t.artist,
        albumImage: t.albumImage ?? null,
        uri: t.uri,
        addedBy: t.addedBy,
        addedAt: t.addedAt,
      })),
    context: state.context
      ? {
          uri: state.context.uri,
          name: state.context.name,
          image: state.context.image ?? null,
        }
      : null,
    positionMs: currentPositionMs(state),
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
      context: state.context,
      positionMs: state.positionMs,
      playingSince: state.playingSince,
      playingSource: state.playingSource,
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
    context: doc?.context
      ? {
          uri: doc.context.uri,
          name: doc.context.name,
          image: doc.context.image ?? null,
          tracks: doc.context.tracks.map((t) => ({
            trackId: t.trackId,
            title: t.title,
            artist: t.artist,
            albumImage: t.albumImage ?? null,
            uri: t.uri,
          })),
          index: doc.context.index,
        }
      : null,
    positionMs: doc?.positionMs ?? 0,
    playingSince: doc?.playingSince ? doc.playingSince.getTime() : null,
    playingSource: doc?.playingSource ?? 'queue',
  });
}

async function pauseIfUnattended(roomId) {
  await ensureLoaded(roomId);
  const state = roomQueues.get(roomId);
  if (state?.isPlaying) {
    state.positionMs = currentPositionMs(state);
    state.isPlaying = false;
    state.playingSince = null;
    await persist(roomId);
  }
}

async function unload(roomId) {
  const state = roomQueues.get(roomId);
  if (state && state.isPlaying) {
    state.positionMs = currentPositionMs(state);
    state.isPlaying = false;
    state.playingSince = null;
    await persist(roomId);
  }
  roomQueues.delete(roomId);
}

async function getQueue(roomId) {
  await ensureLoaded(roomId);
  return toResponse(roomId);
}

function getCurrentTrack(roomId) {
  const state = roomQueues.get(roomId);
  if (!state) return null;
  return currentOf(state);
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

  if (state.currentIndex === -1 && state.playingSource !== 'context') {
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
    if (state.playingSource !== 'context') {
      state.isPlaying = false;
    }
  } else if (idx < state.currentIndex) {
    state.currentIndex -= 1;
  } else if (idx === state.currentIndex) {
    state.currentIndex = Math.min(state.currentIndex, state.tracks.length - 1);
  }

  await persist(roomId);
  broadcast(roomId, 'music:track_removed');
  return toResponse(roomId);
}

// orderedTrackIds covers only the PENDING queue (what users see and drag);
// the currently-playing track is managed server-side and stays first.
async function reorder(roomId, orderedTrackIds) {
  await ensureLoaded(roomId);
  const state = roomQueues.get(roomId);
  if (!state) throw new Error('Queue state not found for room ' + roomId);

  const current =
    state.playingSource === 'queue' &&
    state.currentIndex >= 0 &&
    state.currentIndex < state.tracks.length
      ? state.tracks[state.currentIndex]
      : null;

  const pending = state.tracks.filter((t) => t !== current);
  const pendingIds = new Set(pending.map((t) => t.trackId));
  const incoming = new Set(orderedTrackIds);

  for (const id of orderedTrackIds) {
    if (!pendingIds.has(id)) {
      const err = new Error(`Track not found: ${id}`);
      err.code = 'INVALID_TRACK_ID';
      throw err;
    }
  }
  if (incoming.size !== pendingIds.size) {
    const err = new Error(
      'orderedTrackIds must include every queued track exactly once'
    );
    err.code = 'INVALID_TRACK_ID';
    throw err;
  }

  const trackMap = new Map(pending.map((t) => [t.trackId, t]));
  const orderedPending = orderedTrackIds.map((id) => trackMap.get(id));
  state.tracks = current ? [current, ...orderedPending] : orderedPending;
  state.currentIndex = current ? 0 : -1;

  await persist(roomId);
  broadcast(roomId, 'music:queue_updated');
  return toResponse(roomId);
}

async function setPlayback(roomId, isPlaying) {
  await ensureLoaded(roomId);
  const state = roomQueues.get(roomId);
  if (!state) throw new Error('Queue state not found for room ' + roomId);

  if (isPlaying && !state.isPlaying) {
    state.playingSince = Date.now();
  } else if (!isPlaying && state.isPlaying) {
    state.positionMs = currentPositionMs(state);
    state.playingSince = null;
  }
  state.isPlaying = isPlaying;
  await persist(roomId);
  broadcast(roomId, 'music:playback_updated');
  return toResponse(roomId);
}

async function playFromPlaylist(roomId, playlist) {
  await ensureLoaded(roomId);
  const state = roomQueues.get(roomId);
  if (!state) throw new Error('Queue state not found for room ' + roomId);

  state.context = {
    uri: playlist.uri,
    name: playlist.name,
    image: playlist.image ?? null,
    tracks: playlist.tracks,
    index: playlist.tracks.length > 0 ? 1 : 0,
  };
  state.playingSource = 'context';
  state.currentIndex = -1;
  state.isPlaying = playlist.tracks.length > 0;
  resetPosition(state);

  await persist(roomId);

  broadcast(roomId, 'music:playback_updated');
  broadcast(roomId, 'music:queue_updated');

  return toResponse(roomId);
}

async function skipToNext(roomId, endedTrackId) {
  await ensureLoaded(roomId);
  const state = roomQueues.get(roomId);
  if (!state) throw new Error('Queue state not found for room ' + roomId);

  if (endedTrackId) {
    const current = currentOf(state);
    if (!current || current.trackId !== endedTrackId) {
      return toResponse(roomId);
    }
  }

  if (
    state.playingSource === 'queue' &&
    state.currentIndex >= 0 &&
    state.currentIndex < state.tracks.length
  ) {
    state.tracks.splice(state.currentIndex, 1);
  }
  state.currentIndex = -1;

  if (state.tracks.length > 0) {
    state.playingSource = 'queue';
    state.currentIndex = 0;
    state.isPlaying = true;
  } else if (state.context && state.context.index < state.context.tracks.length) {
    state.playingSource = 'context';
    state.context.index += 1;
    state.isPlaying = true;
  } else {
    state.playingSource = 'queue';
    state.isPlaying = false;
  }
  resetPosition(state);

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
  playFromPlaylist,
  pauseIfUnattended,
  ensureLoaded,
  unload,
  toResponse,
  reset,
};
