import { useCallback, useEffect, useRef, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { controlPlayback, toggleMute } from "../services/musicSlice";
import {
  checkSpotifyLinked,
  getSpotifyLoginUrl,
  refreshSpotifyToken,
} from "../services/SpotifyPlayerApi";

const SDK_SCRIPT_URL = "https://sdk.scdn.co/spotify-player.js";
const SDK_LOAD_TIMEOUT_MS = 10000;
const RECREATE_READY_TIMEOUT_MS = 10000;

let sdkLoadPromise: Promise<typeof Spotify> | null = null;
let sharedPlayer: Spotify.Player | null = null;
let sharedPlayerInitPromise: Promise<Spotify.Player> | null = null;
let sharedDeviceId: string | null = null;
let sharedPlayerReady = false;
let lastEndedTrackId: string | null = null;
let onTrackEnded: ((trackId: string) => void) | null = null;
let notifyReady: ((ready: boolean, deviceId: string | null) => void) | null =
  null;
let notifyError: ((message: string) => void) | null = null;
let readyWaiters: ((deviceId: string) => void)[] = [];

function waitForSpotify(): Promise<typeof Spotify> {
  if (window.Spotify) return Promise.resolve(window.Spotify);
  if (sdkLoadPromise) return sdkLoadPromise;

  sdkLoadPromise = new Promise((resolve, reject) => {
    const timeoutId = window.setTimeout(() => {
      sdkLoadPromise = null;
      reject(new Error("Spotify Web Playback SDK failed to load"));
    }, SDK_LOAD_TIMEOUT_MS);

    const priorReady = window.onSpotifyWebPlaybackSDKReady;
    window.onSpotifyWebPlaybackSDKReady = () => {
      priorReady?.();
      if (window.Spotify) {
        window.clearTimeout(timeoutId);
        resolve(window.Spotify);
      }
    };

    if (!document.querySelector(`script[src="${SDK_SCRIPT_URL}"]`)) {
      const script = document.createElement("script");
      script.src = SDK_SCRIPT_URL;
      script.async = true;
      script.onerror = () => {
        window.clearTimeout(timeoutId);
        sdkLoadPromise = null;
        reject(new Error("Failed to load Spotify Web Playback SDK script"));
      };
      document.body.appendChild(script);
    }
  });

  return sdkLoadPromise;
}

export function pauseSharedPlayer(): void {
  sharedPlayer?.pause().catch(() => {});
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

async function createSharedPlayer(): Promise<Spotify.Player> {
  const SpotifySDK = await waitForSpotify();
  const player = new SpotifySDK.Player({
    name: "Study Room Player",
    getOAuthToken: (cb) => {
      refreshSpotifyToken()
        .then(({ accessToken }) => cb(accessToken))
        .catch(() => notifyError?.("Failed to refresh Spotify token"));
    },
  });

  player.addListener("ready", async ({ device_id }) => {
    sharedDeviceId = device_id;
    sharedPlayerReady = true;
    notifyReady?.(true, device_id);
    const waiters = readyWaiters;
    readyWaiters = [];
    waiters.forEach((resolve) => resolve(device_id));
    try {
      const { accessToken } = await refreshSpotifyToken();
      await transferPlayback(device_id, accessToken);
    } catch {
      // Non-fatal: user can select this device in Spotify Connect manually.
    }
  });

  player.addListener("not_ready", () => {
    sharedPlayerReady = false;
    notifyReady?.(false, sharedDeviceId);
  });

  player.addListener("player_state_changed", (state) => {
    if (!state) return;
    const current = state.track_window.current_track;
    if (!state.paused) {
      lastEndedTrackId = null;
      return;
    }
    if (
      state.position === 0 &&
      current?.id &&
      current.id !== lastEndedTrackId &&
      state.track_window.previous_tracks.some((t) => t.id === current.id)
    ) {
      lastEndedTrackId = current.id;
      onTrackEnded?.(current.id);
    }
  });

  const onPlayerError = ({ message }: { message: string }) => {
    notifyError?.(message);
  };
  player.addListener("initialization_error", onPlayerError);
  player.addListener("authentication_error", onPlayerError);
  player.addListener("account_error", onPlayerError);

  sharedPlayer = player;
  const connected = await player.connect();
  if (!connected) {
    notifyError?.(
      "Could not connect the Spotify player. Try disabling ad blockers and refresh."
    );
  }

  return player;
}

function ensureSharedPlayer(): Promise<Spotify.Player> {
  if (sharedPlayer) return Promise.resolve(sharedPlayer);
  if (!sharedPlayerInitPromise) {
    sharedPlayerInitPromise = createSharedPlayer().catch((err) => {
      sharedPlayer = null;
      sharedPlayerInitPromise = null;
      throw err;
    });
  }
  return sharedPlayerInitPromise;
}

function destroySharedPlayer() {
  sharedPlayer?.disconnect();
  sharedPlayer = null;
  sharedPlayerInitPromise = null;
  sharedDeviceId = null;
  sharedPlayerReady = false;
  lastEndedTrackId = null;
  readyWaiters = [];
}

function waitForReady(timeoutMs: number): Promise<string | null> {
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => {
      readyWaiters = readyWaiters.filter((w) => w !== onReady);
      resolve(null);
    }, timeoutMs);
    const onReady = (deviceId: string) => {
      window.clearTimeout(timer);
      resolve(deviceId);
    };
    readyWaiters.push(onReady);
  });
}

async function recreateSharedPlayer(): Promise<string | null> {
  destroySharedPlayer();
  const readyPromise = waitForReady(RECREATE_READY_TIMEOUT_MS);
  try {
    await ensureSharedPlayer();
  } catch {
    return null;
  }
  return readyPromise;
}

// Recovery ladder for a device Spotify no longer recognizes: reconnecting the
// live instance re-registers it far more reliably than creating a second
// player in the same page, so a full recreate is the last resort.
export async function reviveSharedPlayer(): Promise<string | null> {
  if (sharedPlayer) {
    sharedPlayerReady = false;
    const readyPromise = waitForReady(5000);
    sharedPlayer.connect();
    const deviceId = await readyPromise;
    if (deviceId) return deviceId;
  }
  return recreateSharedPlayer();
}

export function useSpotifyPlayer(roomId: string | undefined) {
  const dispatch = useAppDispatch();
  const isMuted = useAppSelector((state) => state.music.isMuted);

  const [isLinked, setIsLinked] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [oauthMessage, setOauthMessage] = useState<string | null>(null);
  const [isCheckingLink, setIsCheckingLink] = useState(true);

  const playerRef = useRef<Spotify.Player | null>(null);
  const deviceIdRef = useRef<string | null>(null);
  const roomIdRef = useRef(roomId);

  useEffect(() => {
    roomIdRef.current = roomId;
  }, [roomId]);

  useEffect(() => {
    notifyReady = (ready, deviceId) => {
      deviceIdRef.current = deviceId;
      setIsReady(ready);
      setIsConnecting(false);
    };
    notifyError = (message) => {
      setError(message);
      setIsConnecting(false);
    };
    return () => {
      notifyReady = null;
      notifyError = null;
    };
  }, []);

  useEffect(() => {
    onTrackEnded = (trackId: string) => {
      const currentRoomId = roomIdRef.current;
      if (currentRoomId) {
        dispatch(
          controlPlayback({
            roomId: currentRoomId,
            action: "skip",
            endedTrackId: trackId,
          })
        );
      }
    };
    return () => {
      onTrackEnded = null;
    };
  }, [dispatch]);

  const handleOAuthCallback = useCallback(() => {
    const params = new URLSearchParams(window.location.search);
    const spotifyStatus = params.get("spotify");
    if (!spotifyStatus) return;

    const reason = params.get("reason");
    window.history.replaceState({}, "", window.location.pathname);

    if (spotifyStatus === "linked") {
      setOauthMessage("Spotify account linked successfully.");
      setIsLinked(true);
      setError(null);
    } else if (spotifyStatus === "error") {
      setError(`Spotify linking failed: ${reason ?? "unknown error"}`);
      setIsLinked(false);
    }
  }, []);

  const initializePlayer = useCallback(async () => {
    if (sharedPlayer) {
      playerRef.current = sharedPlayer;
      deviceIdRef.current = sharedDeviceId;
      setIsReady(sharedPlayerReady);
      if (!sharedPlayerReady) {
        setIsConnecting(true);
        sharedPlayer.connect();
      }
      return;
    }
    setIsConnecting(true);
    setError(null);
    try {
      playerRef.current = await ensureSharedPlayer();
      deviceIdRef.current = sharedDeviceId;
      setIsReady(sharedPlayerReady);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to initialize player"
      );
    } finally {
      setIsConnecting(false);
    }
  }, []);

  const connectSpotify = useCallback(async () => {
    setIsConnecting(true);
    setError(null);
    try {
      const returnTo = window.location.pathname;
      const url = await getSpotifyLoginUrl(returnTo);
      window.location.href = url;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to start Spotify login"
      );
      setIsConnecting(false);
    }
  }, []);

  const play = useCallback(() => {
    if (roomId) dispatch(controlPlayback({ roomId, action: "play" }));
  }, [dispatch, roomId]);

  const pause = useCallback(() => {
    if (roomId) dispatch(controlPlayback({ roomId, action: "pause" }));
  }, [dispatch, roomId]);

  const skip = useCallback(() => {
    if (roomId) dispatch(controlPlayback({ roomId, action: "skip" }));
  }, [dispatch, roomId]);

  const handleToggleMute = useCallback(() => {
    dispatch(toggleMute());
  }, [dispatch]);

  const dismissOauthMessage = useCallback(() => setOauthMessage(null), []);

  useEffect(() => {
    const id = window.setTimeout(handleOAuthCallback, 0);
    return () => window.clearTimeout(id);
  }, [handleOAuthCallback]);

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      setIsCheckingLink(true);
      try {
        const linked = await checkSpotifyLinked();
        if (cancelled) return;
        setIsLinked(linked);
        if (linked) await initializePlayer();
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to check Spotify link status"
          );
        }
      } finally {
        if (!cancelled) setIsCheckingLink(false);
      }
    }

    bootstrap();
    return () => {
      cancelled = true;
      playerRef.current = null;
      pauseSharedPlayer();
    };
  }, [initializePlayer]);

  const isMutedRef = useRef(isMuted);
  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;
    player.setVolume(isMuted ? 0 : 0.5).catch(console.error);
  }, [isMuted]);

  return {
    isLinked,
    isReady,
    isMuted,
    error,
    isConnecting,
    isCheckingLink,
    oauthMessage,
    playerRef,
    deviceIdRef,
    connectSpotify,
    play,
    pause,
    skip,
    handleToggleMute,
    dismissOauthMessage,
  };
}
