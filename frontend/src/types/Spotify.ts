export interface SpotifyTrack {
    trackId: string;
    title: string;
    artist: string;
    albumImage: string | null;
    durationMs?: number; // To potentially change
    uri: string;
}