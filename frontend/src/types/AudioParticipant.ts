export type AudioParticipant = {
  userId: string;
  name: string;
  isMuted: boolean;
  isDeafened: boolean;
}

export type AudioParticipantsResponse = {
  roomId: string;
  participants: AudioParticipant[];
}
