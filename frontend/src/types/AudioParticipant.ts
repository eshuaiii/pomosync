export type AudioParticipant = {
  userId: string;
  name: string;
  isMuted: boolean;
  isDeafened: boolean;
  isSpeaking: boolean;
};

export type AudioParticipantsResponse = {
  roomId: string;
  participants: AudioParticipant[];
};

export type AudioTokenResponse = {
  token: string;
  livekitUrl: string;
  roomId: string;
};
