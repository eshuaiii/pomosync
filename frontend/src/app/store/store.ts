import { configureStore, isRejectedWithValue } from "@reduxjs/toolkit";
import authReducer from "@/features/Auth/services/authSlice";
import taskReducer from "@/features/TaskBoard/services/TaskBoardSlice";
import audioReducer from "@/features/CallSidebar/services/audioSlice";
import studyRoomReducer from "@/features/studyRoom/stores/studyRoomSlice";
import pomoTimerReducer from "@/features/PomoTimer/services/PomoTimerSlice";
import chatReducer from "@/features/ChatBox/services/chatSlice";
import errorReducer, { setError } from "@/app/store/errorSlice";
import musicReducer from "@/features/SpotifyPlayer/services/musicSlice";
import userProfileReducer from "@/features/UserProfile/services/userProfileSlice";
import leaderboardReducer from "@/features/Leaderboard/services/leaderboardSlice";

const errorMiddleware = (store: any) => (next: any) => (action: any) => {
  if (isRejectedWithValue(action)) {
    store.dispatch(setError(action.payload as string));
  }
  return next(action);
};

export const store = configureStore({
  reducer: {
    auth: authReducer,
    tasks: taskReducer,
    audio: audioReducer,
    studyRoom: studyRoomReducer,
    pomoTimer: pomoTimerReducer,
    chat: chatReducer,
    music: musicReducer,
    userProfile: userProfileReducer,
    leaderboard: leaderboardReducer,
    error: errorReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(errorMiddleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
