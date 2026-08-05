import { useEffect } from "react";

import { connectSocket } from "@/app/socket";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { selectRoomId } from "@/shared/utils/apiUtils";
import {
  clearTasks,
  loadTasks,
  socketTaskCreated,
  socketTaskUpdated,
  socketTaskDeleted,
  socketUserLeft,
} from "../services/TaskBoardSlice";
import type { Task } from "@/types/Task";

// Loads initial task state and subscribes to task/presence socket events.
export function useTaskBoardSync() {
  const dispatch = useAppDispatch();
  const roomId = useAppSelector(selectRoomId);

  useEffect(() => {
    if (!roomId) return;

    const socket = connectSocket(roomId);
    dispatch(loadTasks());

    const onParticipants = () => dispatch(loadTasks());
    const onTaskCreated = (data: Task) => dispatch(socketTaskCreated(data));
    const onTaskUpdated = (data: Task) => dispatch(socketTaskUpdated(data));
    const onTaskDeleted = (data: { taskId: string; userId: string }) =>
      dispatch(socketTaskDeleted(data));
    const onUserJoined = () => dispatch(loadTasks());
    const onUserLeft = (data: { userId: string }) =>
      dispatch(socketUserLeft(data));

    socket.on("room:participants", onParticipants);
    socket.on("task:created", onTaskCreated);
    socket.on("task:updated", onTaskUpdated);
    socket.on("task:deleted", onTaskDeleted);
    socket.on("user:joined", onUserJoined);
    socket.on("user:left", onUserLeft);

    return () => {
      socket.off("room:participants", onParticipants);
      socket.off("task:created", onTaskCreated);
      socket.off("task:updated", onTaskUpdated);
      socket.off("task:deleted", onTaskDeleted);
      socket.off("user:joined", onUserJoined);
      socket.off("user:left", onUserLeft);
      dispatch(clearTasks());
    };
  }, [roomId, dispatch]);
}
