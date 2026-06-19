export type TimerMode = "focus" | "break";

export type TimerAction = "start" | "pause" | "reset";

export type TimerState = {
  mode: TimerMode;
  remainingSeconds: number;
  isRunning: boolean;
  startedAt: string | null;
};
