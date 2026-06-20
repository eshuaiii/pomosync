import type { Task as TaskType } from "@/types/Task";
import { useAppDispatch } from "@/app/store/hooks";
import { editTask } from "../services/TaskBoardSlice";
import "./Task.css";

interface TaskProps {
  task: TaskType;
  canComplete?: boolean;
}

export default function Task({ task, canComplete = false }: TaskProps) {
  const dispatch = useAppDispatch();

  const handleComplete = () => {
    if (!canComplete || task.status === "completed") return;
    dispatch(editTask({ taskId: task.taskId, updates: { status: "completed" } }));
  };

  return (
    <div className="task">
      <input
        type="checkbox"
        checked={false}
        disabled={!canComplete}
        onChange={handleComplete}
        // TODO: add aria label for accessibility
      />

      <span className="task__title">
        {task.title}
      </span>
    </div>
  );
}