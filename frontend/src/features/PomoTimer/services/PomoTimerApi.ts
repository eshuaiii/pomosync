import type {
  TimerAction,
  TimerConfigurePayload,
  TimerMode,
  TimerState,
} from "@/types/Timer";
import { parseError, roomBaseUrl } from "@/shared/utils/apiUtils";

export async function getTimer(roomId: string): Promise<TimerState> {
  const response = await fetch(`${roomBaseUrl(roomId)}/timer`, {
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
  action: Exclude<TimerAction, "configure">,
  mode?: TimerMode
): Promise<TimerState> {
  const body: { action: TimerAction; mode?: TimerMode } = { action };
  if (mode) body.mode = mode;

  const response = await fetch(`${roomBaseUrl(roomId)}/timer`, {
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

export async function configureTimer(
  roomId: string,
  durations: TimerConfigurePayload
): Promise<TimerState> {
  const response = await fetch(`${roomBaseUrl(roomId)}/timer`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ action: "configure", ...durations }),
  });

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  return (await response.json()) as TimerState;
}
