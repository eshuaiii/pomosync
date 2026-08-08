export type TimerMode = "focus" | "break" | "longBreak";

export type TimerAction = "start" | "pause" | "reset" | "mode" | "configure";

export type TimerState = {
  mode: TimerMode;
  focusDurationSeconds: number;
  breakDurationSeconds: number;
  longBreakDurationSeconds: number;
  remainingSeconds: number;
  isRunning: boolean;
  startedAt: string | null;
  cycleCount: number;
  longBreakInterval: number;
  autoAdvance: boolean;
};

export type TimerConfigurePayload = {
  focusDurationSeconds?: number;
  breakDurationSeconds?: number;
  longBreakDurationSeconds?: number;
  longBreakInterval?: number;
  autoAdvance?: boolean;
};
