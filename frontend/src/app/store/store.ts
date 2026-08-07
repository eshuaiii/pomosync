import {
  configureStore,
  isRejectedWithValue,
  type Middleware,
} from "@reduxjs/toolkit";
import authReducer from "@/features/Auth/services/authSlice";
import taskReducer from "@/features/TaskBoard/services/TaskBoardSlice";
import audioReducer from "@/features/CallSidebar/services/audioSlice";
import studyRoomReducer from "@/features/studyRoom/stores/studyRoomSlice";
import pomoTimerReducer from "@/features/PomoTimer/services/PomoTimerSlice";
import chatReducer from "@/features/ChatBox/services/chatSlice";
import musicReducer from "@/features/SpotifyPlayer/services/musicSlice";
import userProfileReducer from "@/features/UserProfile/services/userProfileSlice";
import leaderboardReducer from "@/features/Leaderboard/services/leaderboardSlice";
import toastReducer, { showToast } from "@/app/store/toastSlice";
import notificationsReducer from "@/app/store/notificationsSlice";
import themeReducer from "@/app/store/themeSlice";
import type { ThunkError } from "@/app/store/createAppThunk";

const errorMiddleware: Middleware = (store) => (next) => (action) => {
  if (isRejectedWithValue(action)) {
    const payload = action.payload as ThunkError | string | undefined;
    if (typeof payload === "string") {
      store.dispatch(showToast(payload));
    } else if (payload && !payload.silent) {
      store.dispatch(showToast(payload.message));
    }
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
    toasts: toastReducer,
    notifications: notificationsReducer,
    theme: themeReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(errorMiddleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
