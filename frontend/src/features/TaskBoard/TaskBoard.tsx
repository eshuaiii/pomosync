import UserTaskList from "./components/UserTaskList";
import { useTaskBoardSync } from "./hooks/useTaskBoardSync";

import { useAppSelector } from "@/app/store/hooks";

import "./TaskBoard.css";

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
  );
}
