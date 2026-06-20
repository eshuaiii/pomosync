import { useEffect } from "react";

import socket from "@/app/socket";
import { useAppDispatch } from "@/app/store/hooks";
import {
    loadTasks,
    socketTaskCreated,
    socketTaskUpdated,
    socketTaskDeleted,
    socketUserLeft,
} from "../services/TaskBoardSlice";
import type { Task } from "@/types/Task";

/**
 * Loads initial task state and subscribes to task/presence socket events.
 * Call once from TaskBoard.
 */
export function useTaskBoardSync() {
    const dispatch = useAppDispatch();

    useEffect(() => {
        // Named handlers are required so socket.off only removes THIS hook's listeners
        // and doesn't clobber handlers registered elsewhere (e.g. useStudyRoomSync)
        const onParticipants = () => dispatch(loadTasks());
        const onTaskCreated = (data: Task) => dispatch(socketTaskCreated(data));
        const onTaskUpdated = (data: Task) => dispatch(socketTaskUpdated(data));
        const onTaskDeleted = (data: { taskId: string; userId: string }) => dispatch(socketTaskDeleted(data));
        const onUserJoined = () => dispatch(loadTasks());
        const onUserLeft = (data: { userId: string }) => dispatch(socketUserLeft(data));

        // room:participants confirms we're registered as online — use this to prevent
        // a race condition where loadTasks() fires before our socket is registered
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
        };
    }, [dispatch]);
}
