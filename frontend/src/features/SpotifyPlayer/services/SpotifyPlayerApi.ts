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

let cachedToken: { accessToken: string; expiresAt: number } | null = null;
let refreshInFlight: Promise<SpotifyTokenResponse> | null = null;

export async function refreshSpotifyToken(): Promise<SpotifyTokenResponse> {
  if (cachedToken && Date.now() < cachedToken.expiresAt - 60_000) {
    return {
      accessToken: cachedToken.accessToken,
      expiresIn: Math.floor((cachedToken.expiresAt - Date.now()) / 1000),
    };
  }
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = apiFetch<SpotifyTokenResponse>("/spotify/refresh", {
    method: "POST",
  })
    .then((data) => {
      cachedToken = {
        accessToken: data.accessToken,
        expiresAt: Date.now() + data.expiresIn * 1000,
      };
      return data;
    })
    .finally(() => {
      refreshInFlight = null;
    });
  return refreshInFlight;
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
export interface PlaylistResult {
  playlistId: string;
  name: string;
  owner: string;
  image: string | null;
  uri: string;
}

export async function searchPlaylists(query: string): Promise<PlaylistResult[]> {
  const data = await apiFetch<{ results: PlaylistResult[] }>(
    `/spotify/playlists?q=${encodeURIComponent(query)}`
  );
  return data.results;
}





export async function fetchPlaylistCovers(
  playlistIds: string[]
): Promise<Record<string, string | null>> {
  const { accessToken } = await refreshSpotifyToken();
  const entries = await Promise.all(
    playlistIds.map(async (id) => {
      try {
        const res = await fetch(
          `https://api.spotify.com/v1/playlists/${id}?fields=images`,
          { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        if (!res.ok) return [id, null] as const;
        const data = await res.json();
        return [id, data.images?.[0]?.url ?? null] as const;
      } catch {
        return [id, null] as const;
      }
    })
  );
  return Object.fromEntries(entries);
}
