import { useEffect, useRef } from "react";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { connectSocket } from "@/app/socket";
import {
  fetchQueue,
  socketQueueUpdated,
  socketPlaybackUpdated,
  syncPlayback,
  type Track,
} from "@/features/SpotifyPlayer/services/musicSlice";
import { selectRoomId } from "@/shared/utils/apiUtils";

interface MusicSyncPayload {
  currentTrack: Track | null;
  queue: Track[];
  isPlaying: boolean;
}

interface PlaybackPayload {
  isPlaying: boolean;
  currentTrack: Track | null;
}

export function useMusicSync(
  playerRef: React.RefObject<Spotify.Player | null>,
  deviceIdRef: React.RefObject<string | null>
) {
  const dispatch = useAppDispatch();
  const isMuted = useAppSelector((state) => state.music.isMuted);
  const isMutedRef = useRef(isMuted);
  const roomId = useAppSelector(selectRoomId);

  useEffect(() => {
    isMutedRef.current = isMuted;
    if (playerRef.current) {
      playerRef.current.setVolume(isMuted ? 0 : 0.5);
    }
  }, [isMuted, playerRef]);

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
        await dispatch(syncPlayback({ roomId, deviceId: deviceIdRef.current }));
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
