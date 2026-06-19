import { configureStore } from "@reduxjs/toolkit";
import authReducer from "@/features/Auth/services/AuthSlice";
import taskReducer from "@/features/TaskBoard/services/TaskBoardSlice";

// import exampleReducer from "@/features/example/exampleSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    tasks: taskReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;