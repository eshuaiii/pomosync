import type { SpotifyTrack } from "@/types/Spotify";

const API_URL = "http://127.0.0.1:3000/spotify";

export async function getSpotifyLoginUrl(): Promise<string> {
  const response = await fetch(`${API_URL}/login`, {
    credentials: "include",
  });

  console.log(response)

  if (!response.ok) {
    throw new Error("Failed to get Spotify login URL");
  }

  const data = await response.json();

  return data.redirectUrl;
}

export async function refreshSpotifyToken() {
  const response = await fetch(`${API_URL}/refresh`, {
    method: "POST",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Failed to refresh Spotify token");
  }

  return response.json();
}

export async function searchTracks(
  query: string
): Promise<SpotifyTrack[]> {
  const response = await fetch(
    `${API_URL}/search?q=${encodeURIComponent(query)}`,
    {
      credentials: "include",
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new Error(error);
  }

  const data = await response.json();

  return data.results as SpotifyTrack[];
}