import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { getTasks, createTask, updateTask, deleteTask } from "./TaskBoardApi";
import type { UserTask, Task } from "@/types/Task";

interface TaskState {
    UserTasks: UserTask[];
    // status: "idle" | "loading" | "error";
    // error: string | null;
}

const initialState: TaskState = {
    UserTasks: [],
    // status: "idle",
    // error: null,
};

// Thunks
export const loadTasks = createAsyncThunk("tasks/loadTasks", async () => {
    return await getTasks();
});

export const addTask = createAsyncThunk(
    "tasks/addTask",
    async (args: { title: string; description?: string; priority?: string }) => {
        return await createTask(args.title, args.description, args.priority);
    }
);

export const editTask = createAsyncThunk(
    "tasks/editTask",
    async (args: { taskId: string; updates: Partial<{ title: string; description: string; status: string; priority: string; isCurrent: boolean }> }) => {
        return await updateTask(args.taskId, args.updates);
    }
);

export const removeTask = createAsyncThunk("tasks/removeTask", async (taskId: string) => {
    await deleteTask(taskId);
    return taskId;
});

const taskSlice = createSlice({
    name: "tasks",
    initialState,
    reducers: {
        // Socket event handlers — called directly from socket listeners
        socketTaskCreated(state, action) {
            const task: Task = action.payload;
            const list = state.UserTasks.find((u) => u.userId === task.userId);
            if (list) {
                list.tasks.push(task);
            }
        },
        socketTaskUpdated(state, action) {
            const updated: Task = action.payload;
            const list = state.UserTasks.find((u) => u.userId === updated.userId);
            if (!list) return;

            list.tasks = list.tasks.filter((t) => t.taskId !== updated.taskId);
            if (updated.status !== "completed") {
                list.tasks.push(updated);
            }
        },
        socketTaskDeleted(state, action) {
            const { taskId, userId } = action.payload as { taskId: string; userId: string };
            const list = state.UserTasks.find((u) => u.userId === userId);
            if (list) {
                list.tasks = list.tasks.filter((t) => t.taskId !== taskId);
            }
        },
        socketUserLeft(state, action) {
            const { userId } = action.payload as { userId: string };
            state.UserTasks = state.UserTasks.filter((u) => u.userId !== userId);
        },
    },
    extraReducers: (builder) => {
        builder // TODO: fix error handling
            // .addCase(loadTasks.pending, (state) => {
            //     state.status = "loading";
            //     state.error = null;
            // })
            .addCase(loadTasks.fulfilled, (state, action) => {
                // state.status = "idle";
                console.log("Tasks loaded: ", action.payload); // TODO: remove
                state.UserTasks = action.payload.map((userTask) => ({
                    ...userTask,
                    tasks: userTask.tasks.filter((t) => t.status !== "completed"),
                }));
            })
            // .addCase(loadTasks.rejected, (state, action) => {
            //     state.status = "error";
            //     state.error = action.error.message ?? "Failed to load tasks";
            // });
            .addCase(editTask.fulfilled, (state, action) => {
                const updated = action.payload;
                const list = state.UserTasks.find((u) => u.userId === updated.userId);
                if (!list) return;

                list.tasks = list.tasks.filter((t) => t.taskId !== updated.taskId);
                if (updated.status !== "completed") {
                    list.tasks.push(updated);
                }
            });
    },
});

export const { socketTaskCreated, socketTaskUpdated, socketTaskDeleted, socketUserLeft } = taskSlice.actions;
export default taskSlice.reducer;