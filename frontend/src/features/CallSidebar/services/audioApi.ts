import { type AudioTokenResponse } from "@/types/AudioParticipant";

const API_URL = "http://localhost:3000/audio"; // TODO: change to environment variable once beyond MVP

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
