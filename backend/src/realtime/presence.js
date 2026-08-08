// track users with active socket connection per room
// Map<roomId, Map<userId, Set<socketId>>>

const activeRooms = new Map();

// returns true if this is the first connection in this room
function addConnection(roomId, userId, socketId) {
  const key = userId.toString();

  if (!activeRooms.has(roomId)) {
    activeRooms.set(roomId, new Map());
  }
  
  const room = activeRooms.get(roomId);
  if (!room.has(key)) {
    room.set(key, new Set());
  }

  room.get(key).add(socketId);

  return room.get(key).size === 1;
}

// returns true if this was the last connection in this room
function removeConnection(roomId, userId, socketId) {
  const key = userId.toString();
  const room = activeRooms.get(roomId);
  if (!room) return false;

  const sockets = room.get(key);
  if (!sockets) return false;

  sockets.delete(socketId);
  if (sockets.size === 0) {
    room.delete(key);
    if (room.size === 0) {
      activeRooms.delete(roomId);
    }
    return true;
  }
  return false;
}

function getActiveUserIds(roomId) {
  return Array.from(activeRooms.get(roomId)?.keys() ?? []);
}

function isUserActive(roomId, userId) {
  return activeRooms.get(roomId)?.has(userId.toString()) ?? false;
}

// Map<roomId, Map<userId, { name, profilePhoto }>>
const callRooms = new Map();

function joinCallRoster(roomId, userId, name, profilePhoto = null) {
  const key = userId.toString();
  if (!callRooms.has(roomId)) {
    callRooms.set(roomId, new Map());
  }
  const room = callRooms.get(roomId);
  if (room.has(key)) return false;
  room.set(key, { name, profilePhoto: profilePhoto ?? null });
  return true;
}

function leaveCallRoster(roomId, userId) {
  const key = userId.toString();
  const room = callRooms.get(roomId);
  if (!room || !room.has(key)) return false;
  room.delete(key);
  if (room.size === 0) {
    callRooms.delete(roomId);
  }
  return true;
}

// Debounce offline broadcasts so brief socket churn (refreshes, StrictMode
// remounts, network blips) doesn't spam joined/left notifications.
const pendingOffline = new Map();

function offlineKey(roomId, userId) {
  return `${roomId}:${String(userId)}`;
}

function scheduleOffline(roomId, userId, callback) {
  cancelPendingOffline(roomId, userId);
  const grace = Number(process.env.PRESENCE_GRACE_MS ?? 3000);
  const key = offlineKey(roomId, userId);
  pendingOffline.set(
    key,
    setTimeout(() => {
      pendingOffline.delete(key);
      callback();
    }, grace)
  );
}

function hasPendingOffline(roomId, userId) {
  return pendingOffline.has(offlineKey(roomId, userId));
}

function cancelPendingOffline(roomId, userId) {
  const key = offlineKey(roomId, userId);
  const timer = pendingOffline.get(key);
  if (timer) {
    clearTimeout(timer);
    pendingOffline.delete(key);
    return true;
  }
  return false;
}

function getCallRoster(roomId) {
  return Array.from(callRooms.get(roomId)?.entries() ?? []).map(
    ([userId, entry]) => ({
      userId,
      name: entry.name,
      profilePhoto: entry.profilePhoto ?? null,
    })
  );
}

module.exports = {
  addConnection,
  removeConnection,
  getActiveUserIds,
  isUserActive,
  joinCallRoster,
  leaveCallRoster,
  getCallRoster,
  scheduleOffline,
  cancelPendingOffline,
  hasPendingOffline,
};
