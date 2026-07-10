import { type AudioTokenResponse } from "@/types/AudioParticipant";
import { parseError, roomBaseUrl } from "@/shared/utils/apiUtils";

export async function fetchAudioToken(
  roomId: string
): Promise<AudioTokenResponse> {
  const response = await fetch(`${roomBaseUrl(roomId)}/audio/token`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  const data = await response.json();
  return data as AudioTokenResponse;
}
