import type { RootState } from "@/app/store/store";

export const BASE_API_URL =
  import.meta.env.VITE_API_URL ?? "http://127.0.0.1:3000";

export async function parseError(response: Response): Promise<string> {
  const data = await response.json().catch(() => ({}));
  return (
    data.error?.message ||
    (await response.text().catch(() => "")) ||
    `Request failed (${response.status})`
  );
}

export async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let message = "Something went wrong";
    try {
      const data = await response.json();
      if (data.error?.message) {
        message = data.error.message;
      }
    } catch {
      // keep default message
    }
    throw new Error(message);
  }
  return response.json();
}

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

export function roomBaseUrl(roomId: string): string {
  return `${BASE_API_URL}/rooms/${roomId}`;
}
