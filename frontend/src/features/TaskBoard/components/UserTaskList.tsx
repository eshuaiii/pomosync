import "./UserTaskList.css";

import Task from "../components/Task";
import testProfile from "@/assets/test.png";

import type { Task as TaskType } from "@/types/Task";

interface userTaskListProps {
  userName: string;
  isCurrentUser?: boolean;
  tasks: TaskType[];
}

export default function UserTaskList({
  userName,
  isCurrentUser = false,
  tasks,
}: userTaskListProps) {
  return (
    <div className="user-task-list">
      <div className="user-task-list__header">
        <img
          src={testProfile}
          alt={userName}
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
        <div className="user-task-list__add-task-container">
          <button className="user-task-list__add-task-button">
            + Add Task
          </button>
        </div>
      )}

      <div className="user-task-list__task-list">
        {tasks.map((task) => (
          <Task
            key={task.taskId}
            task={task}
          />
        ))}
      </div>
    </div>
  );
}