import { useState } from "react";
import "./UserTaskList.css";

import Task from "../components/Task";
import testProfile from "@/assets/test.png";

import type { Task as TaskType } from "@/types/Task";

import { useAppDispatch } from "@/app/store/hooks";
import { addTask } from "../services/TaskBoardSlice";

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
  const dispatch = useAppDispatch();
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState("");

  const handleAddTask = () => {
    if (!newTitle.trim()) return;
    dispatch(addTask({ title: newTitle }));
    setNewTitle("");
    setIsAdding(false);
  };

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
          {isAdding ? (
            <>
              <input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddTask()}
                placeholder="Task title..."
                autoFocus
              />
              <button onClick={handleAddTask}>Add</button>
              <button
                onClick={() => {
                  setIsAdding(false);
                  setNewTitle("");
                }}
              >
                Cancel
              </button>
            </>
          ) : (
            <button
              className="user-task-list__add-task-button"
              onClick={() => setIsAdding(true)}
            >
              + Add Task
            </button>
          )}
        </div>
      )}

      <div className="user-task-list__task-list">
        {tasks
          .filter((task) => task.status !== "completed")
          .map((task) => (
            <Task key={task.taskId} task={task} canComplete={isCurrentUser} />
          ))}
      </div>
    </div>
  );
}
