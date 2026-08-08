import { useEffect, useRef } from "react";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { connectSocket } from "@/app/socket";
import { reviveSharedPlayer } from "./useSpotifyPlayer";
import {
  fetchQueue,
  socketQueueUpdated,
  socketPlaybackUpdated,
  syncPlayback,
  type Track,
  type PlaylistContext,
} from "@/features/SpotifyPlayer/services/musicSlice";
import { selectRoomId } from "@/shared/utils/apiUtils";

interface MusicSyncPayload {
  currentTrack: Track | null;
  queue: Track[];
  context?: PlaylistContext | null;
  isPlaying: boolean;
}

interface PlaybackPayload {
  isPlaying: boolean;
  currentTrack: Track | null;
  context?: PlaylistContext | null;
}

export function useMusicSync(
  playerRef: React.RefObject<Spotify.Player | null>,
  deviceIdRef: React.RefObject<string | null>
) {
  const dispatch = useAppDispatch();
  const isMuted = useAppSelector((state) => state.music.isMuted);
  const isMutedRef = useRef(isMuted);
  const isDeafened = useAppSelector((state) => state.music.isDeafened);
  const isDeafenedRef = useRef(isDeafened);
  const roomId = useAppSelector(selectRoomId);

  useEffect(() => {
    isDeafenedRef.current = isDeafened;
  }, [isDeafened]);

  useEffect(() => {
    isMutedRef.current = isMuted;
    if (playerRef.current) {
      playerRef.current.setVolume(isMuted ? 0 : 0.5);
    }
  }, [isMuted, playerRef]);

    // A freshly created SDK device takes a moment to register with Spotify's
    // Web API, so retry in place before rebuilding the player.
  const syncWithRecovery = async (targetRoomId: string) => {
    for (let attempt = 0; attempt < 3; attempt++) {
      const deviceId = deviceIdRef.current;
      if (!deviceId) return;
      const result = await dispatch(
        syncPlayback({ roomId: targetRoomId, deviceId })
      );
      if (!syncPlayback.rejected.match(result)) return;
      if (result.payload?.code !== "SPOTIFY_NO_DEVICE") return;
      await new Promise((resolve) => setTimeout(resolve, 1200));
    }
    const freshDeviceId = await reviveSharedPlayer();
    if (freshDeviceId) {
      deviceIdRef.current = freshDeviceId;
      await dispatch(syncPlayback({ roomId: targetRoomId, deviceId: freshDeviceId }));
    }
  };

  useEffect(() => {
    if (!roomId) return;

    dispatch(fetchQueue(roomId));

    const socket = connectSocket(roomId);

    const onTrackAdded = (payload: MusicSyncPayload) => {
      dispatch(socketQueueUpdated(payload));
    };

    const onTrackRemoved = (payload: MusicSyncPayload) => {
      dispatch(socketQueueUpdated(payload));
    };

    const onQueueUpdated = (payload: MusicSyncPayload) => {
      dispatch(socketQueueUpdated(payload));
    };

    const onPlaybackUpdated = async (payload: PlaybackPayload) => {
      dispatch(socketPlaybackUpdated(payload));

      if (isDeafenedRef.current) return;

      const player = playerRef.current;
      if (!player || !deviceIdRef.current) return;

      const state = await player.getCurrentState();
      const localUri = state?.track_window.current_track?.uri ?? null;
      const targetUri = payload.currentTrack?.uri ?? null;

      if (targetUri && localUri === targetUri) {
        if (payload.isPlaying) {
          await player.resume();
        } else {
          await player.pause();
        }
      } else {
        await syncWithRecovery(roomId);
      }

      player.setVolume(isMutedRef.current ? 0 : 0.5);
    };

    socket.on("music:track_added", onTrackAdded);
    socket.on("music:track_removed", onTrackRemoved);
    socket.on("music:queue_updated", onQueueUpdated);
    socket.on("music:playback_updated", onPlaybackUpdated);

    return () => {
      socket.off("music:track_added", onTrackAdded);
      socket.off("music:track_removed", onTrackRemoved);
      socket.off("music:queue_updated", onQueueUpdated);
      socket.off("music:playback_updated", onPlaybackUpdated);
    };
  }, [roomId, dispatch, playerRef]);
}
