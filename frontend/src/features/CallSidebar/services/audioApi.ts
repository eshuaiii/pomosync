import { type AudioTokenResponse } from "@/types/AudioParticipant";
import { apiFetch } from "@/shared/utils/apiFetch";
import { roomBasePath } from "@/shared/utils/apiUtils";

export async function fetchAudioToken(
  roomId: string
): Promise<AudioTokenResponse> {
  return apiFetch<AudioTokenResponse>(`${roomBasePath(roomId)}/audio/token`);
}
