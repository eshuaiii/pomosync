import { io, type Socket } from "socket.io-client";

let socket: Socket | null = null;
let currentRoomId: string | null = null;

export function connectSocket(roomId: string): Socket {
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

export function disconnectSocket(): void {
  socket?.disconnect();
  socket = null;
  currentRoomId = null;
}
