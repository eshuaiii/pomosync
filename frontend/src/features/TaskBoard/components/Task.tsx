import { useState } from "react";
import type { Task as TaskType } from "@/types/Task";

import { useAppDispatch } from "@/app/store/hooks";

import { editTask, removeTask } from "../services/TaskBoardSlice";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import StarIcon from "@mui/icons-material/Star";
import StarBorderIcon from "@mui/icons-material/StarBorder";

import "./Task.css";
import Menu from "@/shared/components/menu/Menu";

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
          status: completed ? "todo" : "completed",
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
    <div
      className={`task ${canComplete ? "task--can-complete" : "task--cannot-complete"}${
        task.isCurrent && !completed ? " task--current" : ""
      }`}
    >
      <input
        type="checkbox"
        checked={completed}
        disabled={!canComplete}
        onChange={handleComplete}
        className={`${!canComplete ? "task--cannot-complete" : "" } ${completed ? "task--completed" : ""}`}
      />

      {isEditing ? (
        <input
          className={`task__edit-input ${completed ? "task--completed" : ""}`}
          value={title}
          autoFocus
          onChange={(e) => setTitle(e.target.value)}
          onBlur={finishEditing}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              finishEditing();
            }

            if (e.key === "Escape") {
              setTitle(task.title);
              setIsEditing(false);
            }
          }}
        />
      ) : (
        <span
          className={`task__title ${
            completed ? "task__title--completed task--completed" : ""
          } ${!canComplete ? "task--cannot-complete" : "" }`}
          onDoubleClick={() => {
            if (canComplete) {
              setIsEditing(true);
            }
          }}
        >
          {task.title}
        </span>
      )}

      {task.isCurrent && !completed && (
        <StarIcon className="task__current-icon" titleAccess="Current task" />
      )}

      {canComplete && (
        <Menu
          items={[
            {
              label: task.isCurrent ? "Unset current task" : "Set as current task",
              icon: task.isCurrent ? <StarIcon /> : <StarBorderIcon />,
              onClick: () =>
                dispatch(
                  editTask({
                    taskId: task.taskId,
                    updates: { isCurrent: !task.isCurrent },
                  })
                ),
            },
            {
              label: "Rename",
              icon: <EditIcon />,
              onClick: () => setIsEditing(true),
            },
            {
              label: "Delete",
              icon: <DeleteIcon />,
              danger: true,
              onClick: () => dispatch(removeTask(task)),
            },
          ]}
        >
            <MoreVertIcon />
        </Menu>
      )}
    </div>
  );
}