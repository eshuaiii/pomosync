import { useEffect } from "react";

// import { mockUsers, mockTasks} from "./mockData";
import UserTaskList from "./components/UserTaskList";

import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { loadTasks, socketTaskCreated, socketTaskUpdated, socketTaskDeleted, socketUserLeft } from "./services/TaskBoardSlice";

import "./TaskBoard.css"
import socket from "@/app/socket";

export default function TaskBoard() {
    const dispatch = useAppDispatch();
    const userTasksLists = useAppSelector((state) => state.tasks.UserTasks);
    const currentUser = useAppSelector((state) => state.auth.userProfile);
    console.log("Current user in TaskBoard: ", currentUser);

    useEffect(() => {
        // room:participants confirms we're online in a room
        // use this to prevent race condition on loading participants before we're online
        socket.on("room:participants", () => dispatch(loadTasks()));
        socket.on("task:created", (data) => dispatch(socketTaskCreated(data)));
        socket.on("task:updated", (data) => dispatch(socketTaskUpdated(data)));
        socket.on("task:deleted", (data) => dispatch(socketTaskDeleted(data)));
        socket.on("user:joined", () => dispatch(loadTasks()));
        socket.on("user:left", (data) => dispatch(socketUserLeft(data)));

        return () => {
            // once TaskBoard unmounts
            socket.off("room:participants");
            socket.off("task:created");
            socket.off("task:updated");
            socket.off("task:deleted");
            socket.off("user:joined");
            socket.off("user:left");
    };
    }, []);

    return (
        <div className="task-board">
            {userTasksLists.map((userTaskList) => (
                <UserTaskList
                    key={userTaskList.userId}
                    userName={userTaskList.name}
                    isCurrentUser={currentUser?._id === userTaskList.userId}
                    tasks={userTaskList.tasks}
                />
            ))}
        </div>
        // <div className="task-board">
        //     {mockUsers.map((user) => (
        //         <UserTaskList
        //             key={user.id}
        //             userName={user.name}
        //             isCurrentUser={true} // TODO: Add utility function to check current session userId matches
        //             tasks={mockTasks.filter(
        //                 (task) => task.userId === user.id
        //             )}
        //         />
        //     ))}
        // </div>
    );
}