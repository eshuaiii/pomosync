import UserTaskList from "./components/UserTaskList";
import { useTaskBoardSync } from "./hooks/useTaskBoardSync";

import { useAppSelector } from "@/app/store/hooks";

import "./TaskBoard.css"

export default function TaskBoard() {
    useTaskBoardSync();
    const userTasksLists = useAppSelector((state) => state.tasks.UserTasks);
    const currentUser = useAppSelector((state) => state.auth.userProfile);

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