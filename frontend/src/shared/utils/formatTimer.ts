export function formatTimerSeconds(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(
    2,
    "0"
  )}`;
}

import type { TimerMode } from "@/types/Timer";

export function formatTimerMode(mode: TimerMode): string {
  if (mode === "break") return "Short Break";
  if (mode === "longBreak") return "Long Break";
  return "Focus";
}
