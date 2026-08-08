import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

import type { TimerConfigurePayload, TimerMode, TimerState } from "@/types/Timer";
import { requireRoomId } from "@/shared/utils/apiUtils";
import { createAppThunk } from "@/app/store/createAppThunk";
import { configureTimer, getTimer, updateTimer } from "./PomoTimerApi";

type PomoTimerState = {
  timer: TimerState | null;
  timerExpired: boolean;
  loadStatus: "idle" | "loading" | "error";
  focusMode: boolean;
};

const initialState: PomoTimerState = {
  timer: null,
  timerExpired: false,
  loadStatus: "idle",
  focusMode: false,
};

export const loadTimer = createAppThunk(
  "pomoTimer/loadTimer",
  async (_, { getState }) => {
    const roomId = requireRoomId(getState);
    return await getTimer(roomId);
  },
  { silent: true }
);

export const startTimer = createAppThunk(
  "pomoTimer/startTimer",
  async (mode: TimerMode | undefined, { getState }) => {
    const roomId = requireRoomId(getState);
    return await updateTimer(roomId, "start", mode);
  }
);

export const pauseTimer = createAppThunk(
  "pomoTimer/pauseTimer",
  async (_, { getState }) => {
    const roomId = requireRoomId(getState);
    return await updateTimer(roomId, "pause");
  }
);

export const resetTimer = createAppThunk(
  "pomoTimer/resetTimer",
  async (_, { getState }) => {
    const roomId = requireRoomId(getState);
    return await updateTimer(roomId, "reset");
  }
);

export const switchTimerMode = createAppThunk(
  "pomoTimer/switchTimerMode",
  async (mode: TimerMode, { getState }) => {
    const roomId = requireRoomId(getState);
    return await updateTimer(roomId, "mode", mode);
  }
);

export const setTimerDurations = createAppThunk(
  "pomoTimer/setTimerDurations",
  async (durations: TimerConfigurePayload, { getState }) => {
    const roomId = requireRoomId(getState);
    return await configureTimer(roomId, durations);
  },
  { silent: true }
);

const pomoTimerSlice = createSlice({
  name: "pomoTimer",
  initialState,
  reducers: {
    setFocusMode(state, action: PayloadAction<boolean>) {
      state.focusMode = action.payload;
    },
    clearTimerExpired(state) {
      state.timerExpired = false;
    },
    socketTimerState(state, action: PayloadAction<TimerState>) {
      state.timer = action.payload;
    },
    socketTimerExpired(state, action: PayloadAction<TimerState>) {
      state.timer = action.payload;
      state.timerExpired = true;
    },
    clearTimer(state) {
      state.timer = null;
      state.timerExpired = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadTimer.pending, (state) => {
        state.loadStatus = "loading";
      })
      .addCase(loadTimer.fulfilled, (state, action) => {
        state.loadStatus = "idle";
        state.timer = action.payload;
        state.timerExpired = false;
      })
      .addCase(loadTimer.rejected, (state) => {
        state.loadStatus = "error";
      })
      .addCase(startTimer.fulfilled, (state, action) => {
        state.timer = action.payload;
        state.timerExpired = false;
      })
      .addCase(pauseTimer.fulfilled, (state, action) => {
        state.timer = action.payload;
      })
      .addCase(resetTimer.fulfilled, (state, action) => {
        state.timer = action.payload;
        state.timerExpired = false;
      })
      .addCase(switchTimerMode.fulfilled, (state, action) => {
        state.timer = action.payload;
        state.timerExpired = false;
      })
      .addCase(setTimerDurations.fulfilled, (state, action) => {
        state.timer = action.payload;
        state.timerExpired = false;
      });
  },
});

export const {
  setFocusMode,
  clearTimerExpired,
  socketTimerState,
  socketTimerExpired,
  clearTimer,
} = pomoTimerSlice.actions;
export default pomoTimerSlice.reducer;
