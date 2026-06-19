import type { RoomDetails, RoomSummary } from "@/types/Room";
import type { TimerAction, TimerMode, TimerState } from "@/types/Timer";

const API_URL = "http://127.0.0.1:3000/rooms"; // TODO: change to environment variable once beyond MVP

async function parseError(response: Response): Promise<string> {
  const data = await response.json().catch(() => ({}));
  return (
    data.error?.message ||
    (await response.text().catch(() => "")) ||
    `Request failed (${response.status})`
  );
}

export async function listRooms(): Promise<RoomSummary[]> {
  const response = await fetch(API_URL, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  const data = await response.json();
  return data.rooms as RoomSummary[];
}

export async function getRoom(roomId: string): Promise<RoomDetails> {
  const response = await fetch(`${API_URL}/${roomId}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  return (await response.json()) as RoomDetails;
}

export async function getTimer(roomId: string): Promise<TimerState> {
  const response = await fetch(`${API_URL}/${roomId}/timer`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  return (await response.json()) as TimerState;
}

export async function updateTimer(
  roomId: string,
  action: TimerAction,
  mode?: TimerMode,
): Promise<TimerState> {
  const body: { action: TimerAction; mode?: TimerMode } = { action };
  if (mode) body.mode = mode;

  const response = await fetch(`${API_URL}/${roomId}/timer`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  return (await response.json()) as TimerState;
}
