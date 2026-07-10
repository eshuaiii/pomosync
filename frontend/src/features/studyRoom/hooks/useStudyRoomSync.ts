import { useEffect } from "react";

import { connectSocket, disconnectSocket } from "@/app/socket";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { selectRoomId } from "@/shared/utils/apiUtils";
import {
  loadStudyRoom,
  socketParticipants,
  socketUserJoined,
  socketUserLeft,
} from "../stores/studyRoomSlice";
import type { Participant } from "@/types/Room";

// Loads initial room state and subscribes to presence socket events.
export function useStudyRoomSync() {
  const dispatch = useAppDispatch();
  const roomId = useAppSelector(selectRoomId);

  useEffect(() => {
    dispatch(loadStudyRoom());
  }, [dispatch]);

  useEffect(() => {
    if (!roomId) return;

    const socket = connectSocket(roomId);

    const onParticipants = (data: { participants: Participant[] }) =>
      dispatch(socketParticipants(data));
    const onJoined = (participant: Participant) =>
      dispatch(socketUserJoined(participant));
    const onLeft = (data: { userId: string }) => dispatch(socketUserLeft(data));

    socket.on("room:participants", onParticipants);
    socket.on("user:joined", onJoined);
    socket.on("user:left", onLeft);

    return () => {
      socket.off("room:participants", onParticipants);
      socket.off("user:joined", onJoined);
      socket.off("user:left", onLeft);
      disconnectSocket();
    };
  }, [roomId, dispatch]);
}
