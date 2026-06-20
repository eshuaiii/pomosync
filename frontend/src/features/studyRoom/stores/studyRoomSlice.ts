import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from "@reduxjs/toolkit";

import type { Participant } from "@/types/Room";
import type { TimerMode, TimerState } from "@/types/Timer";
import { getRoom, listRooms, updateTimer } from "../services/studyRoomApi";

type StudyRoomState = {
  roomId: string | null;
  roomName: string | null;
  participants: Participant[];
  timer: TimerState | null;
  timerExpired: boolean;
};

const initialState: StudyRoomState = {
  roomId: null,
  roomName: null,
  participants: [],
  timer: null,
  timerExpired: false,
};

export const loadStudyRoom = createAsyncThunk(
  "studyRoom/loadStudyRoom",
  async () => {
    const rooms = await listRooms();
    const room = await getRoom(rooms[0].roomId);
    return room;
  }
);

export const startTimer = createAsyncThunk(
  "studyRoom/startTimer",
  async (args: { roomId: string; mode?: TimerMode }) => {
    return await updateTimer(args.roomId, "start", args.mode);
  }
);

export const pauseTimer = createAsyncThunk(
  "studyRoom/pauseTimer",
  async (roomId: string) => {
    return await updateTimer(roomId, "pause");
  }
);

export const resetTimer = createAsyncThunk(
  "studyRoom/resetTimer",
  async (roomId: string) => {
    return await updateTimer(roomId, "reset");
  }
);

export const switchTimerMode = createAsyncThunk(
  "studyRoom/switchTimerMode",
  async (args: { roomId: string; mode: TimerMode }) => {
    await updateTimer(args.roomId, "start", args.mode);
    return await updateTimer(args.roomId, "pause");
  }
);

function normalizeParticipant(p: Participant & { _id?: string }): Participant {
  return {
    userId: p.userId ?? p._id ?? "",
    name: p.name,
    username: p.username,
    profilePhoto: p.profilePhoto ?? null,
  };
}

const studyRoomSlice = createSlice({
  name: "studyRoom",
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
    socketParticipants(
      state,
      action: PayloadAction<{
        participants: (Participant & { _id?: string })[];
      }>
    ) {
      state.participants =
        action.payload.participants.map(normalizeParticipant);
    },
    socketUserJoined(
      state,
      action: PayloadAction<Participant & { _id?: string }>
    ) {
      const participant = normalizeParticipant(action.payload);
      const exists = state.participants.some(
        (p) => p.userId === participant.userId
      );
      if (!exists) {
        state.participants.push(participant);
      }
    },
    socketUserLeft(state, action: PayloadAction<{ userId: string }>) {
      state.participants = state.participants.filter(
        (p) => p.userId !== action.payload.userId
      );
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadStudyRoom.fulfilled, (state, action) => {
        state.roomId = action.payload.roomId;
        state.roomName = action.payload.name;
        state.participants = action.payload.participants;
        state.timer = action.payload.timerState;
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
      });
  },
});

export const {
  clearTimerExpired,
  socketTimerState,
  socketTimerExpired,
  socketParticipants,
  socketUserJoined,
  socketUserLeft,
} = studyRoomSlice.actions;

export default studyRoomSlice.reducer;
