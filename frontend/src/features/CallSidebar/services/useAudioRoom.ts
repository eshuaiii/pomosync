import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import {
  type Participant,
  Room,
  RoomEvent,
  Track,
  type RemoteParticipant,
} from "livekit-client";
import { useCallback, useRef, useEffect } from "react";
import { showToast } from "@/app/store/toastSlice";
import { notify } from "@/app/store/notificationsSlice";
import {
  fetchToken,
  setInCall,
  setMuted,
  setParticipants,
  updateParticipant,
  addParticipant,
  removeParticipant,
  resetAudio,
  type AudioParticipantState,
  setIsConnecting,
} from "@/features/CallSidebar/services/audioSlice";

function getMutedState(participant: Participant): boolean {
  const pub = Array.from(participant.trackPublications.values()).find(
    (p) => p.track?.kind === Track.Kind.Audio
  );

  return pub?.isMuted ?? false;
}

function participantToState(
  participant: Participant,
  isLocal: boolean
): AudioParticipantState {
  return {
    userId: participant.identity,
    name: participant.name ?? participant.identity,
    isMuted: getMutedState(participant),
    isSpeaking: participant.isSpeaking,
    isLocal,
  };
}

export function useAudioRoom() {
  const dispatch = useAppDispatch();
  const { isInCall, isMuted } = useAppSelector((state) => state.audio);
  const roomRef = useRef<Room | null>(null);

  const syncAllParticipants = useCallback(
    (room: Room) => {
      const all: AudioParticipantState[] = [
        participantToState(room.localParticipant, true),
        ...Array.from(room.remoteParticipants.values()).map((p) =>
          participantToState(p, false)
        ),
      ];
      dispatch(setParticipants(all));
    },
    [dispatch]
  );

  const joinCall = useCallback(async () => {
    dispatch(setIsConnecting(true));
    try {
      const result = await dispatch(fetchToken());
      if (fetchToken.rejected.match(result)) {
        return;
      }

      const { token: newToken, livekitUrl: url } = result.payload as {
        token: string;
        livekitUrl: string;
      };

      const room = new Room({
        adaptiveStream: true,
        dynacast: true,
      });
      roomRef.current = room;

      room.on(
        RoomEvent.ParticipantConnected,
        (participant: RemoteParticipant) => {
          dispatch(addParticipant(participantToState(participant, false)));
          dispatch(
            notify(
              "callActivity",
              `${participant.name ?? participant.identity} joined the call`
            )
          );
        }
      );

      room.on(
        RoomEvent.ParticipantDisconnected,
        (participant: RemoteParticipant) => {
          dispatch(removeParticipant(participant.identity));
          dispatch(
            notify(
              "callActivity",
              `${participant.name ?? participant.identity} left the call`
            )
          );
        }
      );

      room.on(RoomEvent.TrackSubscribed, (track, _publication, participant) => {
        if (track.kind === Track.Kind.Audio) {
          const audioEl = track.attach();
          audioEl.setAttribute("data-participant", participant.identity);
          document.body.appendChild(audioEl);
        }
      });

      room.on(RoomEvent.TrackUnsubscribed, (track) => {
        if (track.kind === Track.Kind.Audio) {
          track.detach().forEach((el) => el.remove());
        }
      });

      room.on(RoomEvent.TrackMuted, (publication, participant) => {
        if (publication.kind === Track.Kind.Audio) {
          dispatch(
            updateParticipant({
              userId: participant.identity,
              isMuted: publication.isMuted,
            })
          );
        }
      });

      room.on(RoomEvent.TrackUnmuted, (publication, participant) => {
        if (publication.kind === Track.Kind.Audio) {
          dispatch(
            updateParticipant({
              userId: participant.identity,
              isMuted: publication.isMuted,
            })
          );
        }
      });

      room.on(RoomEvent.ActiveSpeakersChanged, (speakers: Participant[]) => {
        const speakerIds = new Set(speakers.map((s) => s.identity));
        Array.from(room.remoteParticipants.values()).forEach((p) => {
          dispatch(
            updateParticipant({
              userId: p.identity,
              isSpeaking: speakerIds.has(p.identity),
            })
          );
        });
        dispatch(
          updateParticipant({
            userId: room.localParticipant.identity,
            isSpeaking: speakerIds.has(room.localParticipant.identity),
          })
        );
      });

      room.on(RoomEvent.Disconnected, () => {
        dispatch(resetAudio());
        roomRef.current = null;
      });

      await room.connect(url, newToken);
      await room.localParticipant.setMicrophoneEnabled(true);

      syncAllParticipants(room);
      dispatch(setInCall(true));
      dispatch(setMuted(false));
    } catch (err) {
      console.error("Failed to join call:", err);
      roomRef.current?.disconnect().catch(() => {});
      roomRef.current = null;
      dispatch(
        showToast(
          "Couldn't join the call. Check your microphone permissions and try again."
        )
      );
    } finally {
      dispatch(setIsConnecting(false));
    }
  }, [dispatch, syncAllParticipants]);

  const leaveCall = useCallback(async () => {
    if (roomRef.current) {
      try {
        roomRef.current.remoteParticipants.forEach((participant) => {
          participant.audioTrackPublications.forEach((publication) => {
            publication.track?.detach().forEach((el) => el.remove());
          });
        });
        await roomRef.current.disconnect();
      } catch (err) {
        console.error("Failed to disconnect cleanly:", err);
      } finally {
        roomRef.current = null;
      }
    }
    dispatch(resetAudio());
  }, [dispatch]);

  const toggleMute = useCallback(async () => {
    const room = roomRef.current;
    if (!room) return;

    const newMuted = !isMuted;
    try {
      await room.localParticipant.setMicrophoneEnabled(!newMuted);
    } catch (err) {
      console.error("Failed to toggle microphone:", err);
      dispatch(showToast("Couldn't change your microphone state."));
      return;
    }
    dispatch(setMuted(newMuted));
    dispatch(
      updateParticipant({
        userId: room.localParticipant.identity,
        isMuted: newMuted,
      })
    );
  }, [dispatch, isMuted]);

  useEffect(() => {
    return () => {
      roomRef.current?.disconnect().catch(() => {});
    };
  }, []);

  return { joinCall, leaveCall, toggleMute, isInCall };
}
