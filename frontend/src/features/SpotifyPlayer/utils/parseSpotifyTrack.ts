/**
 * Detect a Spotify track URL or URI and return the track id.
 * Examples:
 *   spotify:track:4uLU6hMCjMI75M1A2tKUQC
 *   https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC?si=...
 */
export function parseSpotifyTrackId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const uriMatch = trimmed.match(/^spotify:track:([a-zA-Z0-9]+)$/);
  if (uriMatch) return uriMatch[1];

  try {
    const url = new URL(trimmed);
    if (
      (url.hostname === "open.spotify.com" ||
        url.hostname.endsWith(".spotify.com")) &&
      url.pathname.includes("/track/")
    ) {
      const parts = url.pathname.split("/");
      const trackIndex = parts.indexOf("track");
      const id = parts[trackIndex + 1];
      if (id && /^[a-zA-Z0-9]+$/.test(id)) return id;
    }
  } catch {
    // not a URL
  }

  return null;
}
