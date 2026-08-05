import { useEffect } from "react";
import { useNavigate } from "react-router";

import { connectSocket, disconnectSocket } from "@/app/socket";
import { attachSocketListeners } from "@/app/socketEvents";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { notify, notifyUserLeft } from "@/app/store/notificationsSlice";
import {
  loadStudyRoom,
  setRoomAccessDenied,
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
  const accessDenied = useAppSelector((state) => state.studyRoom.accessDenied);

  useEffect(() => {
    if (accessDenied) {
      dispatch(setRoomAccessDenied(false));
      navigate("/");
    }
  }, [accessDenied, dispatch, navigate]);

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
    const detachConnectionListeners = attachSocketListeners(socket, dispatch);

    const onParticipants = (data: { participants: Participant[] }) =>
      dispatch(socketParticipants(data));
    const onJoined = (participant: Participant) => {
      dispatch(socketUserJoined(participant));
      dispatch(
        notify("roomPresence", `${participant.name ?? "Someone"} joined the room`)
      );
    };
    const onLeft = (data: { userId: string }) => {
      dispatch(notifyUserLeft(data.userId));
      dispatch(socketUserLeft(data));
    };
    const onHostTransferred = (data: { newHostId: string }) => {
      dispatch(socketHostTransferred(data));
    };
    const onRoomUpdated = (data: {
      name?: string;
      settings?: Partial<Settings>;
    }) => {
      dispatch(socketRoomUpdated(data));
    };

    socket.on("room:participants", onParticipants);
    socket.on("user:joined", onJoined);
    socket.on("user:left", onLeft);
    socket.on("room:host_transferred", onHostTransferred);
    socket.on("room:updated", onRoomUpdated);

    return () => {
      socket.off("room:participants", onParticipants);
      socket.off("user:joined", onJoined);
      socket.off("user:left", onLeft);
      socket.off("room:host_transferred", onHostTransferred);
      socket.off("room:updated", onRoomUpdated);
      detachConnectionListeners();
      disconnectSocket();
    };
  }, [roomId, dispatch, navigate]);
}
