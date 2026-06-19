import { useEffect } from "react";

import socket from "@/app/socket";
import { useAppDispatch } from "@/app/store/hooks";
import {
  clearTimerExpired,
  loadStudyRoom,
  socketParticipants,
  socketTimerExpired,
  socketTimerState,
  socketUserJoined,
  socketUserLeft,
} from "../stores/studyRoomSlice";
import type { TimerState } from "@/types/Timer";
import type { Participant } from "@/types/Room";

/**
 * Loads initial room + timer state and subscribes to timer/presence socket events.
 * Call once from the study room page (e.g. RoomPage).
 */
export function useStudyRoomSync() {
  const dispatch = useAppDispatch();

  useEffect(() => {
    dispatch(loadStudyRoom());

    const onTimer = (state: TimerState) => dispatch(socketTimerState(state));
    const onExpired = (state: TimerState) =>
      dispatch(socketTimerExpired(state));
    const onParticipants = (data: { participants: Participant[] }) =>
      dispatch(socketParticipants(data));
    const onJoined = (participant: Participant) =>
      dispatch(socketUserJoined(participant));
    const onLeft = (data: { userId: string }) =>
      dispatch(socketUserLeft(data));

    socket.on("timer:update", onTimer);
    socket.on("timer:started", onTimer);
    socket.on("timer:paused", onTimer);
    socket.on("timer:reset", onTimer);
    socket.on("timer:expired", onExpired);
    socket.on("room:participants", onParticipants);
    socket.on("user:joined", onJoined);
    socket.on("user:left", onLeft);

    return () => {
      socket.off("timer:update", onTimer);
      socket.off("timer:started", onTimer);
      socket.off("timer:paused", onTimer);
      socket.off("timer:reset", onTimer);
      socket.off("timer:expired", onExpired);
      socket.off("room:participants", onParticipants);
      socket.off("user:joined", onJoined);
      socket.off("user:left", onLeft);
    };
  }, [dispatch]);
}

export { clearTimerExpired };
