import type {
  TimerAction,
  TimerConfigurePayload,
  TimerMode,
  TimerState,
} from "@/types/Timer";
import { apiFetch } from "@/shared/utils/apiFetch";
import { roomBasePath } from "@/shared/utils/apiUtils";

export async function getTimer(roomId: string): Promise<TimerState> {
  return apiFetch<TimerState>(`${roomBasePath(roomId)}/timer`);
}

export async function updateTimer(
  roomId: string,
  action: Exclude<TimerAction, "configure">,
  mode?: TimerMode
): Promise<TimerState> {
  const body: { action: TimerAction; mode?: TimerMode } = { action };
  if (mode) body.mode = mode;

  return apiFetch<TimerState>(`${roomBasePath(roomId)}/timer`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export async function configureTimer(
  roomId: string,
  durations: TimerConfigurePayload
): Promise<TimerState> {
  return apiFetch<TimerState>(`${roomBasePath(roomId)}/timer`, {
    method: "PATCH",
    body: JSON.stringify({ action: "configure", ...durations }),
  });
}
