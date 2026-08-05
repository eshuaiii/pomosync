import { useEffect } from "react";

import { connectSocket } from "@/app/socket";
import { useAppDispatch } from "@/app/store/hooks";
import { notifyChatMessage } from "@/app/store/notificationsSlice";
import type { ChatMessage } from "@/types/ChatMessage";
import {
  clearMessages,
  loadMessages,
  socketMessageReceived,
} from "../services/chatSlice";

export function useChatSync(roomId: string | undefined) {
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (!roomId) {
      return;
    }

    dispatch(loadMessages());

    const socket = connectSocket(roomId);

    const onMessage = (message: ChatMessage) => {
      dispatch(socketMessageReceived(message));
      dispatch(notifyChatMessage(message));
    };

    socket.on("chat:message", onMessage);

    return () => {
      socket.off("chat:message", onMessage);
      dispatch(clearMessages());
    };
  }, [roomId, dispatch]);
}
