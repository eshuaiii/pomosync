// track users with active socket connection
// maps userId -> Set of socketIds (in case of multi tabs/devices)
// TODO: key by roomId for multi-rooms

const activeUsers = new Map();

// returns true if this is the first connection for the user
function addConnection(userId, socketId) {
  const key = userId.toString();
  if (!activeUsers.has(key)) {
    activeUsers.set(key, new Set());
  }
  activeUsers.get(key).add(socketId);

  return activeUsers.get(key).size === 1;
}

// returns true if this was the last connection for the user
function removeConnection(userId, socketId) {
  const key = userId.toString();
  const sockets = activeUsers.get(key);
  if (!sockets) return false;

  sockets.delete(socketId);
  if (sockets.size === 0) {
    activeUsers.delete(key);
    return true;
  }
  return false;
}

function getActiveUserIds() {
  return Array.from(activeUsers.keys());
}

function isUserActive(userId) {
  return activeUsers.has(userId.toString());
}

module.exports = {
  addConnection,
  removeConnection,
  getActiveUserIds,
  isUserActive,
};
