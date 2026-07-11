import { io, type Socket } from "socket.io-client";
import { BASE_API_URL } from "@/shared/utils/apiUtils";

let socket: Socket | null = null;
let currentRoomId: string | null = null;

export function connectSocket(roomId: string): Socket {
  if (socket && currentRoomId === roomId) {
    return socket;
  }

  if (socket) {
    socket.disconnect();
  }

  currentRoomId = roomId;
  socket = io(BASE_API_URL, {
    withCredentials: true,
    autoConnect: true,
    query: { roomId },
  });

  return socket;
}

export function disconnectSocket(): void {
  socket?.disconnect();
  socket = null;
  currentRoomId = null;
}