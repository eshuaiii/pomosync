import { useState } from "react";
import type { Task as TaskType } from "@/types/Task";

import { useAppDispatch } from "@/app/store/hooks";
import { editTask, removeTask } from "../services/TaskBoardSlice";
import DeleteIcon from '@mui/icons-material/Delete';

import "./Task.css";
import IconButton from "@/shared/components/buttons/IconButton";

interface TaskProps {
  task: TaskType;
  canComplete?: boolean;
}

export default function Task({
  task,
  canComplete = false,
}: TaskProps) {
  const dispatch = useAppDispatch();

  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(task.title);

  const completed = task.status === "completed";

  const handleComplete = () => {
    if (!canComplete) return;

    dispatch(
      editTask({
        taskId: task.taskId,
        updates: {
          status: completed ? "active" : "completed",
        },
      })
    );
  };

  const finishEditing = () => {
    const trimmed = title.trim();

    if (!trimmed) {
      setTitle(task.title);
    } else if (trimmed !== task.title) {
      dispatch(
        editTask({
          taskId: task.taskId,
          updates: {
            title: trimmed,
          },
        })
      );
    }

    setIsEditing(false);
  };

  return (
    <div className="task">
      <input
        type="checkbox"
        checked={completed}
        disabled={!canComplete}
        onChange={handleComplete}
      />

      {isEditing ? (
        <input
          className="task__edit-input"
          value={title}
          autoFocus
          onChange={(e) => setTitle(e.target.value)}
          onBlur={finishEditing}
          onKeyDown={(e) => {
            if (e.key === "Enter") finishEditing();
            if (e.key === "Escape") {
              setTitle(task.title);
              setIsEditing(false);
            }
          }}
        />
      ) : (
        <span
          className={`task__title ${completed ? "task__title--completed" : ""
            }`}
          onDoubleClick={() => canComplete && setIsEditing(true)}
        >
          {task.title}
        </span>
      )}

      {canComplete && (
        <div className="task__delete">
          <IconButton
            variant="tertiary"
            onClick={() => dispatch(removeTask(task))}>
            <DeleteIcon />
          </IconButton>
        </div>
      )}
    </div>
  );
}