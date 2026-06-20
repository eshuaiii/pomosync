import { type AudioTokenResponse } from "@/types/AudioParticipant";
import { BASE_API_URL } from "@/shared/utils/apiUtils";
const API_URL = BASE_API_URL + "/audio";

export async function fetchAudioToken(): Promise<AudioTokenResponse> {
  const response = await fetch(`${API_URL}/token`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to fetch audio token: ${errorText}`);
  }

  const data = await response.json();
  return data as AudioTokenResponse;
}
