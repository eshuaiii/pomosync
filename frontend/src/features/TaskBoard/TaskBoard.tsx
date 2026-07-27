import UserTaskList from "./components/UserTaskList";
import { useTaskBoardSync } from "./hooks/useTaskBoardSync";

import { useAppSelector } from "@/app/store/hooks";

import "./TaskBoard.css";

export default function TaskBoard() {
  useTaskBoardSync();
  const userTasksLists = useAppSelector((state) => state.tasks.UserTasks);
  const currentUser = useAppSelector((state) => state.auth.userProfile);
  const currentBoard = userTasksLists.find(
    (list) => list.userId === currentUser?._id
  );

  const participantBoards = userTasksLists.filter(
    (list) => list.userId !== currentUser?._id
  );

  return (
    <div className="task-board">
      {currentBoard &&
        <UserTaskList
          key={currentBoard.userId}
          userName={currentBoard.name}
          isCurrentUser={currentUser?._id === currentBoard.userId}
          tasks={currentBoard.tasks}
        />
      }
      <div className="task-board__other-participants-board">
        <div className="other-participants__header">
          <h3 className="other-participants__title">Participants</h3>
          <span className="task-board__tag">{userTasksLists.length - 1} other participant{(userTasksLists.length - 1 === 1 )  ? "" : "s"}</span>
        </div>
        {/* If more than 4 participants, then we can use the grid styling?*/}
        <div className={`other-participants ${participantBoards.length - 1 > 3 ? "other-participants__grid" : "other-participants__flex"}`}> 
          {participantBoards.length === 0 ? <p className="no-participants-message">No other participants</p> : participantBoards.map((userTaskList) => (
            <UserTaskList
              key={userTaskList.userId}
              userName={userTaskList.name}
              isCurrentUser={currentUser?._id === userTaskList.userId}
              tasks={userTaskList.tasks}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
