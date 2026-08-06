import type { Socket } from "socket.io-client";
import type { AppDispatch } from "@/app/store/store";
import { showToast } from "@/app/store/toastSlice";
import {
  loadStudyRoom,
  setConnectionStatus,
  setRoomAccessDenied,
} from "@/features/studyRoom/stores/studyRoomSlice";
import { loadTasks } from "@/features/TaskBoard/services/TaskBoardSlice";
import { loadMessages } from "@/features/ChatBox/services/chatSlice";
import { loadTimer } from "@/features/PomoTimer/services/PomoTimerSlice";
import { pauseSharedPlayer } from "@/features/SpotifyPlayer/hooks/useSpotifyPlayer";

const FATAL_CODES: Record<string, string> = {
  UNAUTHENTICATED: "You need to be logged in to join this room.",
  ROOM_REQUIRED: "The live connection is missing a room.",
  NOT_A_MEMBER: "You're not a member of this room.",
};

export function attachSocketListeners(socket: Socket, dispatch: AppDispatch) {
  let hasConnected = false;

  const onConnect = () => {
    hasConnected = true;
    dispatch(setConnectionStatus("connected"));
  };

  const onDisconnect = () => {
    if (hasConnected) {
      pauseSharedPlayer();
      dispatch(setConnectionStatus("disconnected"));
    }
  };

  const onConnectError = (err: Error) => {
    const friendly = FATAL_CODES[err.message];
    if (friendly) {
      dispatch(showToast(friendly));
      dispatch(setRoomAccessDenied(true));
      socket.disconnect();
    } else if (hasConnected) {
      dispatch(setConnectionStatus("disconnected"));
    }
  };

  const onReconnect = () => {
    const roomId = (socket.io.opts.query as { roomId?: string })?.roomId;
    if (roomId) {
      dispatch(loadStudyRoom(roomId));
    }
    dispatch(loadTasks());
    dispatch(loadMessages());
    dispatch(loadTimer());
  };

  socket.on("connect", onConnect);
  socket.on("disconnect", onDisconnect);
  socket.on("connect_error", onConnectError);
  socket.io.on("reconnect", onReconnect);

  return () => {
    socket.off("connect", onConnect);
    socket.off("disconnect", onDisconnect);
    socket.off("connect_error", onConnectError);
    socket.io.off("reconnect", onReconnect);
  };
}
