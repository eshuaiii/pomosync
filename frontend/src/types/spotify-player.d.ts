declare namespace Spotify {
  interface PlayerInit {
    name: string;
    getOAuthToken: (cb: (token: string) => void) => void;
    volume?: number;
    enableMediaSession?: boolean;
  }

  interface Image {
    url: string;
    height: number | null;
    width: number | null;
  }

  interface Artist {
    uri: string;
    name: string;
  }

  interface Album {
    uri: string;
    name: string;
    images: Image[];
  }

  interface Track {
    uri: string;
    id: string | null;
    type: string;
    media_type: string;
    name: string;
    is_playable: boolean;
    album: Album;
    artists: Artist[];
  }

  interface WebPlaybackTrack extends Track {
    linked_from: {
      uri: string | null;
      id: string | null;
    };
  }

  interface WebPlaybackState {
    context: {
      uri: string | null;
      metadata: Record<string, unknown> | null;
    };
    disallows: {
      pausing?: boolean;
      resuming?: boolean;
      skipping_prev?: boolean;
      skipping_next?: boolean;
    };
    paused: boolean;
    position: number;
    repeat_mode: number;
    shuffle: boolean;
    track_window: {
      current_track: WebPlaybackTrack | null;
      previous_tracks: WebPlaybackTrack[];
      next_tracks: WebPlaybackTrack[];
    };
  }

  type ErrorTypes =
    | "initialization_error"
    | "authentication_error"
    | "account_error"
    | "playback_error";

  interface PlaybackError {
    message: string;
  }

  class Player {
    constructor(options: PlayerInit);
    connect(): Promise<boolean>;
    disconnect(): void;
    togglePlay(): Promise<void>;
    pause(): Promise<void>;
    resume(): Promise<void>;
    nextTrack(): Promise<void>;
    previousTrack(): Promise<void>;
    getCurrentState(): Promise<WebPlaybackState | null>;
    setVolume(volume: number): Promise<void>;
    activateElement(): Promise<void>;
    addListener(
      event: "ready",
      callback: (data: { device_id: string }) => void
    ): boolean;
    addListener(
      event: "not_ready",
      callback: (data: { device_id: string }) => void
    ): boolean;
    addListener(
      event: "player_state_changed",
      callback: (state: WebPlaybackState | null) => void
    ): boolean;
    addListener(
      event: ErrorTypes,
      callback: (err: PlaybackError) => void
    ): boolean;
    removeListener(
      event: string,
      callback?: (...args: unknown[]) => void
    ): boolean;
  }
}

interface Window {
  Spotify: typeof Spotify;
  onSpotifyWebPlaybackSDKReady?: () => void;
}
