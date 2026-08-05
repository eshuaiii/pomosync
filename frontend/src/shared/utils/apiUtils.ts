import type { RootState } from "@/app/store/store";

export const BASE_API_URL = "/api";

export function selectRoomId(state: RootState): string | null {
  return state.studyRoom.roomId;
}

export function requireRoomId(getState: () => unknown): string {
  const roomId = selectRoomId(getState() as RootState);
  if (!roomId) {
    throw new Error("No room loaded");
  }
  return roomId;
}

export function roomBasePath(roomId: string): string {
  return `/rooms/${roomId}`;
}
