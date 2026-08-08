import type { RoomDetails, RoomFullDetails, Settings } from "@/types/Room";
import { apiFetch } from "@/shared/utils/apiFetch";

export async function listRooms(): Promise<RoomDetails[]> {
  const data = await apiFetch<{ rooms: RoomDetails[] }>("/rooms");
  return data.rooms;
}

export async function joinRoom(code: string): Promise<RoomDetails> {
  const data = await apiFetch<{ room: RoomDetails }>("/rooms/join", {
    method: "POST",
    body: JSON.stringify({ code: code.trim().toUpperCase() }),
  });
  return data.room;
}

export async function updateRoom(
  roomId: string,
  updates: { name?: string; settings?: Partial<Settings> }
): Promise<RoomDetails> {
  const data = await apiFetch<{ room: RoomDetails }>(`/rooms/${roomId}`, {
    method: "PATCH",
    body: JSON.stringify(updates),
  });
  return data.room;
}

export async function deleteRoom(roomId: string): Promise<void> {
  await apiFetch<void>(`/rooms/${roomId}`, { method: "DELETE" });
}

export async function getRoom(roomId: string): Promise<RoomFullDetails> {
  return apiFetch<RoomFullDetails>(`/rooms/${roomId}`);
}

export async function createRoom(name?: string): Promise<RoomDetails> {
  const data = await apiFetch<{ room: RoomDetails }>("/rooms", {
    method: "POST",
    body: JSON.stringify(name ? { name } : {}),
  });
  return data.room;
}

export async function transferHost(
  roomId: string,
  newHostId: string
): Promise<void> {
  await apiFetch(`/rooms/${roomId}/host`, {
    method: "PATCH",
    body: JSON.stringify({ newHostId }),
  });
}

export async function resetCode(
  roomId: string
): Promise<{ code: string; codeExpiresAt: string }> {
  return apiFetch<{ code: string; codeExpiresAt: string }>(
    `/rooms/${roomId}/code`,
    { method: "POST" }
  );
}

export async function removeMember(
  roomId: string,
  userId: string
): Promise<void> {
  await apiFetch(`/rooms/${roomId}/members/${userId}`, { method: "DELETE" });
}

export async function leaveRoom(roomId: string): Promise<{ message: string }> {
  return apiFetch<{ message: string }>(`/rooms/${roomId}/leave`, {
    method: "POST",
  });
}
