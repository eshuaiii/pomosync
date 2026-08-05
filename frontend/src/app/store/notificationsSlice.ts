import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { showToast } from "@/app/store/toastSlice";
import type { AppDispatch, RootState } from "@/app/store/store";

export type NotificationPrefs = {
  timerComplete: boolean;
  chatMessages: boolean;
  callActivity: boolean;
  roomPresence: boolean;
};

export const NOTIFICATION_PREF_LABELS: Record<keyof NotificationPrefs, string> =
  {
    timerComplete: "Timer completed",
    chatMessages: "New chat messages",
    callActivity: "Audio call joins and leaves",
    roomPresence: "Members joining or leaving the room",
  };

const STORAGE_KEY = "pomosync.notificationPrefs";

const defaultPrefs: NotificationPrefs = {
  timerComplete: true,
  chatMessages: true,
  callActivity: true,
  roomPresence: true,
};

function loadPrefs(): NotificationPrefs {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return defaultPrefs;
    return { ...defaultPrefs, ...JSON.parse(stored) };
  } catch {
    return defaultPrefs;
  }
}

const notificationsSlice = createSlice({
  name: "notifications",
  initialState: loadPrefs(),
  reducers: {
    setNotificationPref(
      state,
      action: PayloadAction<{ pref: keyof NotificationPrefs; enabled: boolean }>
    ) {
      state[action.payload.pref] = action.payload.enabled;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        return;
      }
    },
  },
});

export const { setNotificationPref } = notificationsSlice.actions;
export default notificationsSlice.reducer;

export const notify =
  (pref: keyof NotificationPrefs, message: string) =>
  (dispatch: AppDispatch, getState: () => RootState) => {
    if (getState().notifications[pref]) {
      dispatch(showToast(message, "info"));
    }
  };

export const notifyChatMessage =
  (message: { user: { userId: string; name: string | null }; body: string }) =>
  (dispatch: AppDispatch, getState: () => RootState) => {
    const state = getState();
    if (!state.notifications.chatMessages) return;
    if (message.user.userId === state.auth.userProfile?._id) return;
    const body =
      message.body.length > 60 ? `${message.body.slice(0, 60)}…` : message.body;
    dispatch(showToast(`${message.user.name ?? "Someone"}: ${body}`, "info"));
  };

export const notifyUserLeft =
  (userId: string) => (dispatch: AppDispatch, getState: () => RootState) => {
    const state = getState();
    if (!state.notifications.roomPresence) return;
    const participant = state.studyRoom.participants.find(
      (p) => p.userId === userId
    );
    dispatch(
      showToast(`${participant?.name ?? "Someone"} left the room`, "info")
    );
  };
