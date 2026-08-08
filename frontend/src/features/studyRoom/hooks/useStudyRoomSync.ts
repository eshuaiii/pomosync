import { useEffect, useRef } from "react";
import { useNavigate } from "react-router";

import { connectSocket, disconnectSocket } from "@/app/socket";
import { attachSocketListeners } from "@/app/socketEvents";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { notify } from "@/app/store/notificationsSlice";
import { showToast } from "@/app/store/toastSlice";
import { socketCallRoster, type CallRosterEntry } from "@/features/CallSidebar/services/audioSlice";
import { pauseSharedPlayer } from "@/features/SpotifyPlayer/hooks/useSpotifyPlayer";
import {
  loadStudyRoom,
  socketHostTransferred,
  socketRoomUpdated,
  socketParticipants,
  socketUserJoined,
  socketUserLeft,
} from "../stores/studyRoomSlice";
import type { Participant, Settings } from "@/types/Room";

// Loads initial room state and subscribes to presence socket events.
// This hook is the sole owner of the socket connection: other feature hooks
// (chat, timer, task board) only add/remove their own event listeners.
export function useStudyRoomSync(roomId: string | undefined) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const myUserId = useAppSelector((state) => state.auth.userProfile?._id);
  const myUserIdRef = useRef(myUserId);

  useEffect(() => {
    myUserIdRef.current = myUserId;
  }, [myUserId]);

  useEffect(() => {
    if (!roomId) {
      return;
    }

    dispatch(loadStudyRoom(roomId)).then((result) => {
      // Room missing or not accessible; errorMiddleware shows the toast
      if (loadStudyRoom.rejected.match(result)) {
        navigate("/");
      }
    });

    const socket = connectSocket(roomId);
    const detachConnectionListeners = attachSocketListeners(
      socket,
      dispatch,
      roomId,
      () => navigate("/")
    );

    const onParticipants = (data: { participants: Participant[] }) =>
      dispatch(socketParticipants(data));
    const onJoined = (participant: Participant) => {
      dispatch(socketUserJoined(participant));
      dispatch(
        notify("roomPresence", `${participant.name ?? "Someone"} joined the room`)
      );
    };
    const onLeft = (data: { userId: string; name?: string }) => {
      dispatch(notify("roomPresence", `${data.name ?? "Someone"} left the room`));
      dispatch(socketUserLeft(data));
    };
    const onHostTransferred = (data: { newHostId: string }) => {
      dispatch(socketHostTransferred(data));
    };
    const onRoomUpdated = (data: {
      name?: string;
      settings?: Partial<Settings>;
      memberCount?: number;
      code?: string;
      codeExpiresAt?: string;
    }) => {
      dispatch(socketRoomUpdated(data));
    };
    const onKicked = () => {
      dispatch(showToast("You were removed from the room"));
      navigate("/");
    };
    const onCallParticipants = (data: { participants: CallRosterEntry[] }) => {
      dispatch(socketCallRoster(data.participants));
    };
    const onCallUserJoined = (data: CallRosterEntry) => {
      if (data.userId !== myUserIdRef.current) {
        dispatch(notify("callActivity", `${data.name} joined the call`));
      }
    };
    const onCallUserLeft = (data: CallRosterEntry) => {
      if (data.userId !== myUserIdRef.current) {
        dispatch(notify("callActivity", `${data.name} left the call`));
      }
    };

    socket.on("room:participants", onParticipants);
    socket.on("user:joined", onJoined);
    socket.on("user:left", onLeft);
    socket.on("room:host_transferred", onHostTransferred);
    socket.on("room:updated", onRoomUpdated);
    socket.on("room:kicked", onKicked);
    socket.on("call:participants", onCallParticipants);
    socket.on("call:user_joined", onCallUserJoined);
    socket.on("call:user_left", onCallUserLeft);

    return () => {
      socket.off("room:participants", onParticipants);
      socket.off("user:joined", onJoined);
      socket.off("user:left", onLeft);
      socket.off("room:host_transferred", onHostTransferred);
      socket.off("room:updated", onRoomUpdated);
      socket.off("room:kicked", onKicked);
      socket.off("call:participants", onCallParticipants);
      socket.off("call:user_joined", onCallUserJoined);
      socket.off("call:user_left", onCallUserLeft);
      detachConnectionListeners();
      disconnectSocket();
      pauseSharedPlayer();
    };
  }, [roomId, dispatch, navigate]);
}
