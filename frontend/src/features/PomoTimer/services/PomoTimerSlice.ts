import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from "@reduxjs/toolkit";

import type { TimerConfigurePayload, TimerMode, TimerState } from "@/types/Timer";
import { requireRoomId } from "@/shared/utils/apiUtils";
import { configureTimer, getTimer, updateTimer } from "./PomoTimerApi";

type PomoTimerState = {
  timer: TimerState | null;
  timerExpired: boolean;
};

const initialState: PomoTimerState = {
  timer: null,
  timerExpired: false,
};

export const loadTimer = createAsyncThunk(
  "pomoTimer/loadTimer",
  async (_, { getState }) => {
    const roomId = requireRoomId(getState);
    return await getTimer(roomId);
  }
);

export const startTimer = createAsyncThunk(
  "pomoTimer/startTimer",
  async (mode: TimerMode | undefined, { getState }) => {
    const roomId = requireRoomId(getState);
    return await updateTimer(roomId, "start", mode);
  }
);

export const pauseTimer = createAsyncThunk(
  "pomoTimer/pauseTimer",
  async (_, { getState }) => {
    const roomId = requireRoomId(getState);
    return await updateTimer(roomId, "pause");
  }
);

export const resetTimer = createAsyncThunk(
  "pomoTimer/resetTimer",
  async (_, { getState }) => {
    const roomId = requireRoomId(getState);
    return await updateTimer(roomId, "reset");
  }
);

export const switchTimerMode = createAsyncThunk(
  "pomoTimer/switchTimerMode",
  async (mode: TimerMode, { getState }) => {
    const roomId = requireRoomId(getState);
    await updateTimer(roomId, "start", mode);
    return await updateTimer(roomId, "pause");
  }
);

export const setTimerDurations = createAsyncThunk(
  "pomoTimer/setTimerDurations",
  async (durations: TimerConfigurePayload, { getState }) => {
    const roomId = requireRoomId(getState);
    return await configureTimer(roomId, durations);
  }
);

const pomoTimerSlice = createSlice({
  name: "pomoTimer",
  initialState,
  reducers: {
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
      .addCase(loadTimer.fulfilled, (state, action) => {
        state.timer = action.payload;
        state.timerExpired = false;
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
  clearTimerExpired,
  socketTimerState,
  socketTimerExpired,
  clearTimer,
} = pomoTimerSlice.actions;
export default pomoTimerSlice.reducer;
