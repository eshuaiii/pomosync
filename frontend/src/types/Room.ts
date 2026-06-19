import type { TimerState } from "./Timer";

export type Participant = {
  userId: string;
  name: string;
  username: string;
  profilePhoto: string | null;
};

export type RoomSummary = {
  roomId: string;
  name: string;
  isActive: boolean;
  participantCount: number;
};

export type RoomDetails = {
  roomId: string;
  name: string;
  isActive: boolean;
  participants: Participant[];
  timerState: TimerState;
};
