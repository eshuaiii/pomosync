export type TimerMode = "focus" | "break";

export type TimerAction = "start" | "pause" | "reset" | "configure";

export type TimerState = {
  mode: TimerMode;
  focusDurationSeconds: number;
  breakDurationSeconds: number;
  remainingSeconds: number;
  isRunning: boolean;
  startedAt: string | null;
};

export type TimerConfigurePayload = {
  focusDurationSeconds?: number;
  breakDurationSeconds?: number;
};
