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
    <div className="userTaskList">
      <div className="userTaskList__header">
        <img
          src={testProfile}
          alt={userName}
          className="userTaskList__profile-picture"
        />

        <div className="userTaskList__info">
          <h3 className="userTaskList__username">{userName}</h3>

          {isCurrentUser && (
            <span className="userTaskList__your-board-tag">You</span>
          )}
        </div>
      </div>

      {isCurrentUser && (
        <div className="userTaskList__add-task-container">
          <button className="userTaskList__add-task-button">
            + Add Task
          </button>
        </div>
      )}

      <div className="userTaskList__task-list">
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