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

module.exports = {
  addConnection,
  removeConnection,
  getActiveUserIds,
  isUserActive,
};
