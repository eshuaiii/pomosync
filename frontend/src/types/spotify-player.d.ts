declare namespace Spotify {
  interface WebPlaybackTrack {
    name: string;
    artists: { name: string }[];
    album: { images: { url: string }[] };
  }

  interface WebPlaybackState {
    paused: boolean;
    track_window: {
      current_track: WebPlaybackTrack | null;
    };
  }

  class Player {
    constructor(options: {
      name: string;
      getOAuthToken: (cb: (token: string) => void) => void;
      volume?: number;
    });
    connect(): Promise<boolean>;
    togglePlay(): Promise<void>;
    nextTrack(): Promise<void>;
    previousTrack(): Promise<void>;
    addListener(
      event: "ready",
      cb: (data: { device_id: string }) => void
    ): boolean;
    addListener(event: "not_ready", cb: () => void): boolean;
    addListener(
      event: "player_state_changed",
      cb: (state: WebPlaybackState | null) => void
    ): boolean;
    addListener(
      event: "initialization_error" | "authentication_error" | "account_error",
      cb: (error: { message: string }) => void
    ): boolean;
    addListener(event: string, cb: (...args: never[]) => void): boolean;
  }
}

interface Window {
  Spotify: typeof Spotify;
  onSpotifyWebPlaybackSDKReady?: () => void;
}
