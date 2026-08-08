import { useState } from "react";
import "./UserTaskList.css";

import Task from "../components/Task";
import InitialsAvatar from "@/shared/components/InitialsAvatar/InitialsAvatar";

import type { Task as TaskType } from "@/types/Task";

import { useAppDispatch } from "@/app/store/hooks";
import { addTask } from "../services/TaskBoardSlice";
import { thunkErrorMessage } from "@/app/store/createAppThunk";
import IconButton from "@/shared/components/buttons/IconButton";
import AddIcon from "@mui/icons-material/Add";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
import PersonRemoveIcon from "@mui/icons-material/PersonRemove";
import Menu from "@/shared/components/menu/Menu";
import { kickMember, transferHostDuties } from "@/features/studyRoom/stores/studyRoomSlice";

interface userTaskListProps {
  userId: string;
  userName: string;
  profilePhoto?: string | null;
  isCurrentUser?: boolean;
  isHostUser?: boolean;
  canTransferHost?: boolean;
  tasks: TaskType[];
}

const STATUS_ORDER = {
  todo: 0,
  completed: 1,
  in_progress: 2,
} as const;

export default function UserTaskList({
  userId,
  userName,
  profilePhoto = null,
  isCurrentUser = false,
  isHostUser = false,
  canTransferHost = false,
  tasks,
}: userTaskListProps) {
  const dispatch = useAppDispatch();
  const [newTitle, setNewTitle] = useState("");
  const [addError, setAddError] = useState<string | null>(null);

  const isAddDisabled = newTitle.trim().length === 0;

  const handleAddTask = async () => {
    if (!newTitle.trim()) return;
    try {
      await dispatch(addTask({ title: newTitle })).unwrap();
      setNewTitle("");
      setAddError(null);
    } catch (err) {
      setAddError(thunkErrorMessage(err));
    }
  };

  return (
    <div className="user-task-list">
      <div className="user-task-list__header">
        {profilePhoto ? (
          <img
            className="user-task-list__profile-picture"
            src={profilePhoto}
            alt={userName}
          />
        ) : (
          <InitialsAvatar
            name={userName}
            size={36}
            className="user-task-list__profile-picture"
          />
        )}

        <div className="user-task-list__info">
          <h3 className="user-task-list__username">{userName}</h3>

          <div className="user-task-list__tags">
            {isHostUser && (
              <span className="user-task-list__host-tag">Host</span>
            )}
            {isCurrentUser && (
              <span className="user-task-list__your-board-tag">You</span>
            )}
          </div>
        </div>

        {canTransferHost && !isCurrentUser && !isHostUser && (
          <Menu
            items={[
              {
                label: "Make host",
                icon: <SwapHorizIcon fontSize="small" />,
                onClick: () => dispatch(transferHostDuties(userId)),
              },
              {
                label: "Remove from room",
                icon: <PersonRemoveIcon fontSize="small" />,
                onClick: () => dispatch(kickMember(userId)),
              },
            ]}
          >
            <SwapHorizIcon fontSize="small" />
          </Menu>
        )}
      </div>

      {isCurrentUser && (
        <>
          <div className="user-task-list__add-task">
            <input
              className="user-task-list__input"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAddTask()}
              placeholder="Add Task..."
            />

            <IconButton
              disabled={isAddDisabled}
              variant="tertiary"
              onClick={handleAddTask}
            >
              <AddIcon />
            </IconButton>
          </div>
          {addError && (
            <p className="user-task-list__add-error" role="alert">
              {addError}
            </p>
          )}
        </>
      )}

      {tasks.length > 0 ? (
        <div className="user-task-list__task-list">
          {[...tasks] // copy before sorting
          .sort(
            (a, b) =>
              STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
              Number(b.isCurrent) - Number(a.isCurrent)
          )
          .map((task) => (
            <Task key={task.taskId} task={task} canComplete={isCurrentUser} />
          ))}
        </div>
      ) : (
        <div className="user-task-list__no-tasks">
          {isCurrentUser
            ? "Add a task to get started!"
            : "No tasks yet."}
        </div>
      )}
    </div>
  );
}
