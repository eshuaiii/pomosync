import type { Task as TaskType } from "../../../types/Task";
import "./Task.css";

interface TaskProps {
  task: TaskType;
}

export default function Task({ task }: TaskProps) {
  return (
    <div className="task">
      {/* TODO: Mark task as completed */}
      <input
        type="checkbox"
        checked={task.status === "completed"}
        readOnly
      />

      <span className="task__title">
        {task.title}
      </span>
    </div>
  );
}