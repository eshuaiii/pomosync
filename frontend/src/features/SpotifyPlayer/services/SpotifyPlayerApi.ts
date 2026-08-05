import { apiFetch, ApiError } from "@/shared/utils/apiFetch";

export interface SpotifyTokenResponse {
  accessToken: string;
  expiresIn: number;
}

export async function getSpotifyLoginUrl(returnTo?: string): Promise<string> {
  const params = new URLSearchParams();
  if (returnTo) params.set("returnTo", returnTo);

  const query = params.toString() ? `?${params}` : "";
  const data = await apiFetch<{ redirectUrl: string }>(
    `/spotify/login${query}`
  );
  return data.redirectUrl;
}

export async function refreshSpotifyToken(): Promise<SpotifyTokenResponse> {
  return apiFetch<SpotifyTokenResponse>("/spotify/refresh", {
    method: "POST",
  });
}

export async function checkSpotifyLinked(): Promise<boolean> {
  try {
    await apiFetch<SpotifyTokenResponse>("/spotify/refresh", {
      method: "POST",
    });
    return true;
  } catch (err) {
    if (err instanceof ApiError && err.code === "SPOTIFY_NOT_LINKED") {
      return false;
    }
    throw err;
  }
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
  const data = await apiFetch<{ results: SearchResult[] }>(
    `/spotify/search?q=${encodeURIComponent(query)}`
  );
  return data.results;
}