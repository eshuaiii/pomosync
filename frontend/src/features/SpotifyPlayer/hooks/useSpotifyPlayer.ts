import { useCallback, useEffect, useRef, useState } from "react";

import {
  checkSpotifyLinked,
  getSpotifyLoginUrl,
  refreshSpotifyToken,
} from "../services/SpotifyPlayerApi";

export interface CurrentTrack {
  title: string;
  artist: string;
  albumImage: string | null;
}

const SDK_SCRIPT_URL = "https://sdk.scdn.co/spotify-player.js";
const SDK_POLL_INTERVAL_MS = 100;
const SDK_LOAD_TIMEOUT_MS = 10000;

let sdkLoadPromise: Promise<typeof Spotify> | null = null;
let sharedPlayer: Spotify.Player | null = null;
let sharedPlayerInitPromise: Promise<Spotify.Player> | null = null;

function waitForSpotify(): Promise<typeof Spotify> {
  if (window.Spotify) {
    return Promise.resolve(window.Spotify);
  }

  if (sdkLoadPromise) {
    return sdkLoadPromise;
  }

  sdkLoadPromise = new Promise((resolve, reject) => {
    let settled = false;
    const finish = (result: typeof Spotify) => {
      if (settled) return;
      settled = true;
      window.clearInterval(intervalId);
      resolve(result);
    };

    const fail = (error: Error) => {
      if (settled) return;
      settled = true;
      window.clearInterval(intervalId);
      sdkLoadPromise = null;
      reject(error);
    };

    const priorReady = window.onSpotifyWebPlaybackSDKReady;
    window.onSpotifyWebPlaybackSDKReady = () => {
      priorReady?.();
      if (window.Spotify) {
        finish(window.Spotify);
      }
    };

    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[src="${SDK_SCRIPT_URL}"]`
    );

    if (!existingScript) {
      const script = document.createElement("script");
      script.src = SDK_SCRIPT_URL;
      script.async = true;
      script.onerror = () => {
        fail(new Error("Failed to load Spotify Web Playback SDK script"));
      };
      document.body.appendChild(script);
    }

    const startedAt = Date.now();
    const intervalId = window.setInterval(() => {
      if (window.Spotify) {
        finish(window.Spotify);
        return;
      }

      if (Date.now() - startedAt > SDK_LOAD_TIMEOUT_MS) {
        fail(new Error("Spotify Web Playback SDK failed to load"));
      }
    }, SDK_POLL_INTERVAL_MS);
  });

  return sdkLoadPromise;
}

function trackFromState(
  track: Spotify.WebPlaybackTrack | null
): CurrentTrack | null {
  if (!track) {
    return null;
  }

  return {
    title: track.name,
    artist: track.artists.map((artist) => artist.name).join(", "),
    albumImage: track.album.images[0]?.url ?? null,
  };
}

async function transferPlayback(deviceId: string, accessToken: string) {
  await fetch("https://api.spotify.com/v1/me/player", {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ device_ids: [deviceId], play: false }),
  });
}

export function useSpotifyPlayer() {
  const [isLinked, setIsLinked] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [isPaused, setIsPaused] = useState(true);
  const [currentTrack, setCurrentTrack] = useState<CurrentTrack | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [oauthMessage, setOauthMessage] = useState<string | null>(null);
  const [isCheckingLink, setIsCheckingLink] = useState(true);

  const playerRef = useRef<Spotify.Player | null>(null);
  const initStartedRef = useRef(false);

  const handleOAuthCallback = useCallback(() => {
    const params = new URLSearchParams(window.location.search);
    const spotifyStatus = params.get("spotify");

    if (!spotifyStatus) {
      return;
    }

    const reason = params.get("reason");
    window.history.replaceState({}, "", window.location.pathname);

    if (spotifyStatus === "linked") {
      setOauthMessage("Spotify account linked successfully.");
      setIsLinked(true);
      setError(null);
      return;
    }

    if (spotifyStatus === "error") {
      setError(`Spotify linking failed: ${reason ?? "unknown error"}`);
      setIsLinked(false);
    }
  }, []);

  const initializePlayer = useCallback(async () => {
    if (playerRef.current || initStartedRef.current) {
      if (sharedPlayer && !playerRef.current) {
        playerRef.current = sharedPlayer;
      }
      return;
    }

    if (sharedPlayer) {
      playerRef.current = sharedPlayer;
      return;
    }

    if (sharedPlayerInitPromise) {
      playerRef.current = await sharedPlayerInitPromise;
      return;
    }

    initStartedRef.current = true;
    setIsConnecting(true);
    setError(null);

    sharedPlayerInitPromise = (async () => {
      try {
        const SpotifySDK = await waitForSpotify();
        const player = new SpotifySDK.Player({
          name: "Study Room Player",
          getOAuthToken: (cb) => {
            refreshSpotifyToken()
              .then(({ accessToken }) => cb(accessToken))
              .catch(() => {
                setError("Failed to refresh Spotify token");
              });
          },
          volume: 0.5,
        });

        player.addListener("ready", async ({ device_id }) => {
          setIsReady(true);
          setIsConnecting(false);

          try {
            const { accessToken } = await refreshSpotifyToken();
            await transferPlayback(device_id, accessToken);
          } catch {
            // Non-fatal: user can select this device in Spotify Connect manually.
          }
        });

        player.addListener("not_ready", () => {
          setIsReady(false);
        });

        player.addListener("player_state_changed", (state) => {
          if (!state) {
            setCurrentTrack(null);
            setIsPaused(true);
            return;
          }

          setIsPaused(state.paused);
          setCurrentTrack(trackFromState(state.track_window.current_track));
        });

        player.addListener("initialization_error", ({ message }) => {
          setError(`Player initialization failed: ${message}`);
          setIsConnecting(false);
          initStartedRef.current = false;
        });

        player.addListener("authentication_error", ({ message }) => {
          setError(
            `Player authentication failed: ${message}. If requests to apresolve.spotify.com are blocked, allow Spotify domains in your browser or disable ad blockers for this site.`
          );
          setIsConnecting(false);
          initStartedRef.current = false;
        });

        player.addListener("account_error", ({ message }) => {
          setError(`Spotify Premium is required. ${message}`);
          setIsConnecting(false);
          initStartedRef.current = false;
        });

        playerRef.current = player;
        sharedPlayer = player;

        const connected = await player.connect();
        if (!connected) {
          setError(
            "Could not connect the Spotify player. Allow apresolve.spotify.com and *.spotify.com in your browser or ad blocker, then refresh the page."
          );
          setIsConnecting(false);
          initStartedRef.current = false;
        }

        return player;
      } catch (err) {
        sharedPlayer = null;
        sharedPlayerInitPromise = null;
        initStartedRef.current = false;
        setError(
          err instanceof Error ? err.message : "Failed to initialize player"
        );
        setIsConnecting(false);
        throw err;
      }
    })();

    try {
      playerRef.current = await sharedPlayerInitPromise;
    } catch {
      // Error state already set inside sharedPlayerInitPromise.
    }
  }, []);

  const connectSpotify = useCallback(async () => {
    setIsConnecting(true);
    setError(null);

    try {
      const url = await getSpotifyLoginUrl();
      window.location.href = url;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to start Spotify login"
      );
      setIsConnecting(false);
    }
  }, []);

  const togglePlay = useCallback(async () => {
    await playerRef.current?.togglePlay();
  }, []);

  const nextTrack = useCallback(async () => {
    await playerRef.current?.nextTrack();
  }, []);

  const previousTrack = useCallback(async () => {
    await playerRef.current?.previousTrack();
  }, []);

  const dismissOauthMessage = useCallback(() => {
    setOauthMessage(null);
  }, []);

  useEffect(() => {
    handleOAuthCallback();
  }, [handleOAuthCallback]);

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      setIsCheckingLink(true);

      try {
        const linked = await checkSpotifyLinked();
        if (cancelled) {
          return;
        }

        setIsLinked(linked);

        if (linked) {
          await initializePlayer();
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to check Spotify link status"
          );
        }
      } finally {
        if (!cancelled) {
          setIsCheckingLink(false);
        }
      }
    }

    bootstrap();

    return () => {
      cancelled = true;
      playerRef.current = null;
      initStartedRef.current = false;
    };
  }, [initializePlayer]);

  return {
    isLinked,
    isReady,
    isPaused,
    currentTrack,
    error,
    isConnecting,
    isCheckingLink,
    oauthMessage,
    connectSpotify,
    togglePlay,
    nextTrack,
    previousTrack,
    dismissOauthMessage,
  };
}
