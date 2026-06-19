import { configureStore } from "@reduxjs/toolkit";
import authReducer from "@/features/Auth/services/AuthSlice";
import taskReducer from "@/features/TaskBoard/services/TaskBoardSlice";
import audioReducer from "@/features/CallSidebar/services/audioSlice";

// import exampleReducer from "@/features/example/exampleSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    tasks: taskReducer,
    audio: audioReducer
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;