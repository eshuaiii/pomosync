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

interface userTaskListProps {
  userName: string;
  isCurrentUser?: boolean;
  tasks: TaskType[];
}

const STATUS_ORDER = {
  todo: 0,
  completed: 1,
  in_progress: 2,
} as const;

export default function UserTaskList({
  userName,
  isCurrentUser = false,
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
    <div className={`user-task-list ${isCurrentUser ? "user-task-list__current" : ""}`}>
      <div className="user-task-list__header">
        <InitialsAvatar
          name={userName}
          size={36}
          className="user-task-list__profile-picture"
        />

        <div className="user-task-list__info">
          <h3 className="user-task-list__username">{userName}</h3>

          {isCurrentUser && (
            <span className="user-task-list__your-board-tag">You</span>
          )}
        </div>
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
