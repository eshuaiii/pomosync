import { io, type Socket } from "socket.io-client";

let socket: Socket | null = null;
let currentRoomId: string | null = null;
let disconnectTimer: number | null = null;

export function connectSocket(roomId: string): Socket {
  if (disconnectTimer !== null) {
    window.clearTimeout(disconnectTimer);
    disconnectTimer = null;
  }
  if (socket && currentRoomId === roomId) {
    if (socket.disconnected) {
      socket.connect();
    }
    return socket;
  }

  if (socket) {
    socket.disconnect();
  }

  currentRoomId = roomId;
  socket = io(window.location.origin, {
    withCredentials: true,
    autoConnect: true,
    query: { roomId },
  });

  return socket;
}

export function getSocket(): Socket | null {
  return socket;
}

// Deferred so StrictMode's unmount/remount reuses the live connection
// instead of churning the server with disconnect/reconnect pairs.
export function disconnectSocket(): void {
  if (disconnectTimer !== null) {
    window.clearTimeout(disconnectTimer);
  }
  disconnectTimer = window.setTimeout(() => {
    disconnectTimer = null;
    socket?.disconnect();
    socket = null;
    currentRoomId = null;
  }, 200);
}
