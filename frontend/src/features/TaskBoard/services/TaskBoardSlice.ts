import { createSlice } from "@reduxjs/toolkit";
import { getTasks, createTask, updateTask, deleteTask } from "./TaskBoardApi";
import type { UserTask, Task } from "@/types/Task";
import { requireRoomId } from "@/shared/utils/apiUtils";
import { createAppThunk } from "@/app/store/createAppThunk";

interface TaskState {
  UserTasks: UserTask[];
  status: "idle" | "loading" | "error";
  error: string | null;
}

const initialState: TaskState = {
  UserTasks: [],
  status: "idle",
  error: null,
};

// Thunks
export const loadTasks = createAppThunk(
  "tasks/loadTasks",
  async (_, { getState }) => {
    const roomId = requireRoomId(getState);
    return await getTasks(roomId);
  },
  { silent: true }
);

export const addTask = createAppThunk(
  "tasks/addTask",
  async (
    args: { title: string; description?: string; priority?: string },
    { getState }
  ) => {
    const roomId = requireRoomId(getState);
    return await createTask(roomId, args.title, args.description, args.priority);
  },
  { silent: true }
);

export const editTask = createAppThunk(
  "tasks/editTask",
  async (
    args: {
      taskId: string;
      updates: Partial<{
        title: string;
        description: string;
        status: string;
        priority: string;
        isCurrent: boolean;
      }>;
    },
    { getState }
  ) => {
    const roomId = requireRoomId(getState);

    return await updateTask(
      roomId,
      args.taskId,
      args.updates
    );
  }
);

export const removeTask = createAppThunk(
  "tasks/removeTask",
  async (
    args: { taskId: string },
    { getState }
  ) => {
    const roomId = requireRoomId(getState);

    await deleteTask(roomId, args.taskId);

    return args.taskId;
  }
);

const taskSlice = createSlice({
  name: "tasks",
  initialState,

  reducers: {
    socketTaskCreated(state, action) {
      const task: Task = action.payload;

      const list = state.UserTasks.find(
        (u) => u.userId === task.userId
      );

      if (list) {
        list.tasks.push(task);
      }
    },

    socketTaskUpdated(state, action) {
      const updated: Task = action.payload;

      const list = state.UserTasks.find(
        (u) => u.userId === updated.userId
      );

      if (!list) return;

      const taskIndex = list.tasks.findIndex(
        (t) => t.taskId === updated.taskId
      );

      if (taskIndex === -1) return;

      list.tasks[taskIndex] = updated;
      if (updated.isCurrent) {
        list.tasks.forEach((t) => {
          if (t.taskId !== updated.taskId) t.isCurrent = false;
        });
      }
    },

    socketTaskDeleted(state, action) {
      const { taskId, userId } = action.payload as {
        taskId: string;
        userId: string;
      };

      const list = state.UserTasks.find(
        (u) => u.userId === userId
      );

      if (list) {
        list.tasks = list.tasks.filter(
          (t) => t.taskId !== taskId
        );
      }
    },

    clearTasks(state) {
      state.UserTasks = [];
      state.status = "loading";
      state.error = null;
    },

    socketUserLeft(state, action) {
      const { userId } = action.payload as {
        userId: string;
      };

      state.UserTasks = state.UserTasks.filter(
        (u) => u.userId !== userId
      );
    },
  },

  extraReducers: (builder) => {
    builder
      .addCase(loadTasks.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(loadTasks.fulfilled, (state, action) => {
        state.status = "idle";
        state.UserTasks = action.payload;
      })
      .addCase(loadTasks.rejected, (state, action) => {
        state.status = "error";
        state.error = action.payload?.message ?? "Failed to load tasks";
      })
      .addCase(editTask.fulfilled, (state, action) => {
        const updated = action.payload;

        const list = state.UserTasks.find(
          (u) => u.userId === updated.userId
        );

        if (!list) return;

        const taskIndex = list.tasks.findIndex(
          (t) => t.taskId === updated.taskId
        );

        if (taskIndex === -1) return;

        list.tasks[taskIndex] = updated;
        if (updated.isCurrent) {
          list.tasks.forEach((t) => {
            if (t.taskId !== updated.taskId) t.isCurrent = false;
          });
        }
      });
  },
});

export const {
  socketTaskCreated,
  socketTaskUpdated,
  socketTaskDeleted,
  socketUserLeft,
  clearTasks,
} = taskSlice.actions;

export default taskSlice.reducer;