import { BASE_API_URL } from "@/shared/utils/apiUtils";

const API_URL = BASE_API_URL + "/spotify";

export interface SpotifyTokenResponse {
  accessToken: string;
  expiresIn: number;
}

export async function getSpotifyLoginUrl(): Promise<string> {
  const response = await fetch(`${API_URL}/login`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Failed to get Spotify login URL");
  }

  const data = await response.json();
  return data.redirectUrl;
}

export async function refreshSpotifyToken(): Promise<SpotifyTokenResponse> {
  const response = await fetch(`${API_URL}/refresh`, {
    method: "POST",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Failed to refresh Spotify token");
  }

  return response.json() as Promise<SpotifyTokenResponse>;
}

export async function checkSpotifyLinked(): Promise<boolean> {
  const response = await fetch(`${API_URL}/refresh`, {
    method: "POST",
    credentials: "include",
  });

  if (response.ok) {
    return true;
  }

  if (response.status === 401) {
    const data = await response.json().catch(() => null);
    if (data?.error?.code === "SPOTIFY_NOT_LINKED") {
      return false;
    }
  }

  throw new Error("Failed to check Spotify link status");
}

export interface SearchResult {
  trackId: string;
  title: string;
  artist: string;
  albumImage: string | null;
  uri: string;
  durationMs: number;
}

export async function searchTracks(query: string): Promise<SearchResult[]> {
  const res = await fetch(
    `${API_URL}/search?q=${encodeURIComponent(query)}`,
    { credentials: 'include' }
  );

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error?.message ?? 'Search failed');
  }

  const data = await res.json();
  return data.results as SearchResult[];
}