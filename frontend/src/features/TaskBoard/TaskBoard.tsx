import UserTaskList from "./components/UserTaskList";
import { useTaskBoardSync } from "./hooks/useTaskBoardSync";

import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { loadTasks } from "./services/TaskBoardSlice";
import Button from "@/shared/components/buttons/Button";
import Skeleton from "@/shared/components/skeleton/Skeleton";

import "./TaskBoard.css";

export default function TaskBoard() {
  useTaskBoardSync();
  const dispatch = useAppDispatch();
  const userTasksLists = useAppSelector((state) => state.tasks.UserTasks);
  const status = useAppSelector((state) => state.tasks.status);
  const currentUser = useAppSelector((state) => state.auth.userProfile);
  const hostId = useAppSelector((state) => state.studyRoom.hostId);
  const memberCount = useAppSelector((state) => state.studyRoom.memberCount);
  const maxMembers = useAppSelector((state) => state.studyRoom.maxMembers);
  const iAmHost = Boolean(currentUser && hostId === currentUser._id);
  const currentBoard = userTasksLists.find(
    (list) => list.userId === currentUser?._id
  );

  const participantBoards = userTasksLists.filter(
    (list) => list.userId !== currentUser?._id
  );

  if (status === "error" && userTasksLists.length === 0) {
    return (
      <div className="task-board task-board--status" role="alert">
        <p>Couldn't load the task boards.</p>
        <Button variant="secondary" onClick={() => dispatch(loadTasks())}>
          Retry
        </Button>
      </div>
    );
  }

  if (status === "loading" && userTasksLists.length === 0) {
    return (
      <div className="task-board">
        <Skeleton width="min(320px, 100%)" height="100%" className="task-board__skeleton" />
        <Skeleton height="100%" className="task-board__skeleton task-board__skeleton--wide" />
      </div>
    );
  }

  return (
    <div className="task-board">
      {currentBoard &&
        <UserTaskList
          key={currentBoard.userId}
          userId={currentBoard.userId}
          userName={currentBoard.name}
          profilePhoto={currentBoard.profilePhoto}
          isCurrentUser={currentUser?._id === currentBoard.userId}
          isHostUser={currentBoard.userId === hostId}
          tasks={currentBoard.tasks}
        />
      }
      <div className="task-board__other-participants-board">
        <div className="other-participants__header">
          <h3 className="other-participants__title">Participants</h3>
          <span className="task-board__tag">{userTasksLists.length - 1} other participant{(userTasksLists.length - 1 === 1 )  ? "" : "s"}</span>
          {memberCount !== null && maxMembers !== null && (
            <span className="task-board__capacity">
              {memberCount}/{maxMembers} members
            </span>
          )}
        </div>
        {/* If more than 4 participants, then we can use the grid styling?*/}
        <div className={`other-participants ${participantBoards.length - 1 > 3 ? "other-participants__grid" : "other-participants__flex"}`}> 
          {participantBoards.length === 0 ? <p className="no-participants-message">No other participants</p> : participantBoards.map((userTaskList) => (
            <UserTaskList
              key={userTaskList.userId}
              userId={userTaskList.userId}
              userName={userTaskList.name}
              profilePhoto={userTaskList.profilePhoto}
              isCurrentUser={currentUser?._id === userTaskList.userId}
              isHostUser={userTaskList.userId === hostId}
              canTransferHost={iAmHost}
              tasks={userTaskList.tasks}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
