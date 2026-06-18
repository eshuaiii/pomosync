import type { AudioParticipantsResponse } from "@/types/AudioParticipant";

export const mockAudioParticipants: AudioParticipantsResponse = {
  roomId: "room_123",
  participants: [
    {
      userId: "user_123",
      name: "Alison",
      isMuted: false,
      isDeafened: false,
    },
    {
      userId: "user_456",
      name: "Helen",
      isMuted: true,
      isDeafened: false,
    },
    {
      userId: "user_789",
      name: "Eric",
      isMuted: false,
      isDeafened: true,
    },
  ],
};