import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { showToast } from "@/app/store/toastSlice";
import type { AppDispatch, RootState } from "@/app/store/store";

export type NotificationPrefs = {
  timerComplete: boolean;
  callActivity: boolean;
  roomPresence: boolean;
};

export const NOTIFICATION_PREF_LABELS: Record<keyof NotificationPrefs, string> =
  {
    timerComplete: "Timer completed",
    callActivity: "Audio call joins and leaves",
    roomPresence: "Members joining or leaving the room",
  };

const STORAGE_KEY = "pomosync.notificationPrefs";

const defaultPrefs: NotificationPrefs = {
  timerComplete: true,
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
  (dispatch: AppDispatch, getState: () => RootState): boolean => {
    const state = getState();
    if (state.pomoTimer.focusMode && pref !== "timerComplete") {
      return false;
    }
    if (state.notifications[pref]) {
      dispatch(showToast(message, "info"));
      return true;
    }
    return false;
  };


