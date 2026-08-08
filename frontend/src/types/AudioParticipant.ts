export type AudioParticipant = {
  userId: string;
  name: string;
  profilePhoto?: string | null;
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
