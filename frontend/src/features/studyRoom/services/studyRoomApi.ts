import type { RoomDetails, RoomFullDetails, Settings } from "@/types/Room";
import { BASE_API_URL, parseError } from "@/shared/utils/apiUtils";

const API_URL = BASE_API_URL + "/rooms";

export async function listRooms(): Promise<RoomDetails[]> {
  const response = await fetch(API_URL, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  const data = await response.json();
  return data.rooms as RoomDetails[];
}

export async function joinRoom(code: string): Promise<RoomDetails> {
  const response = await fetch(`${API_URL}/join`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ code: code.trim().toUpperCase() }),
  });

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  const data = await response.json();
  return data.room as RoomDetails;
}

export async function updateRoom(
  roomId: string,
  updates: { name?: string; settings?: Partial<Settings> }
): Promise<RoomDetails> {
  const response = await fetch(`${API_URL}/${roomId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(updates),
  });

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  const data = await response.json();
  return data.room as RoomDetails;
}

export async function deleteRoom(roomId: string): Promise<void> {
  const response = await fetch(`${API_URL}/${roomId}`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error(await parseError(response));
  }
}

export async function getRoom(roomId: string): Promise<RoomFullDetails> {
  const response = await fetch(`${API_URL}/${roomId}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  return (await response.json()) as RoomFullDetails;
}

export async function createRoom(name?: string): Promise<RoomDetails> {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(name ? { name } : {}),
  });

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  const data = await response.json();
  return data.room as RoomDetails;
}

export async function leaveRoom(roomId: string): Promise<{ message: string }> {
  const response = await fetch(`${API_URL}/${roomId}/leave`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  return (await response.json()) as { message: string };
}