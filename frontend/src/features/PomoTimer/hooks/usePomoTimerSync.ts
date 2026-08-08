import { useEffect } from "react";

import { connectSocket } from "@/app/socket";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { notify } from "@/app/store/notificationsSlice";
import { playChime } from "@/shared/utils/chime";
import { selectRoomId } from "@/shared/utils/apiUtils";
import type { TimerState } from "@/types/Timer";
import {
  clearTimer,
  loadTimer,
  socketTimerExpired,
  socketTimerState,
} from "../services/PomoTimerSlice";

// Loads initial timer state and subscribes to timer socket events.
export function usePomoTimerSync() {
  const dispatch = useAppDispatch();
  const roomId = useAppSelector(selectRoomId);

  useEffect(() => {
    if (!roomId) {
      dispatch(clearTimer());
      return;
    }

    dispatch(loadTimer());

    const socket = connectSocket(roomId);

    const onTimer = (state: TimerState) => dispatch(socketTimerState(state));
    const onExpired = (state: TimerState) => {
      dispatch(socketTimerExpired(state));
      if (dispatch(notify("timerComplete", "Timer finished. Nice work!"))) {
        playChime();
      }
    };

    socket.on("timer:update", onTimer);
    socket.on("timer:started", onTimer);
    socket.on("timer:paused", onTimer);
    socket.on("timer:reset", onTimer);
    socket.on("timer:configured", onTimer);
    socket.on("timer:expired", onExpired);

    return () => {
      socket.off("timer:update", onTimer);
      socket.off("timer:started", onTimer);
      socket.off("timer:paused", onTimer);
      socket.off("timer:reset", onTimer);
      socket.off("timer:configured", onTimer);
      socket.off("timer:expired", onExpired);
    };
  }, [roomId, dispatch]);
}
