import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from "@reduxjs/toolkit";

import type { Participant } from "@/types/Room";
import { getRoom, joinRoom, listRooms } from "../services/studyRoomApi";

type StudyRoomState = {
  roomId: string | null;
  roomName: string | null;
  participants: Participant[];
};

const initialState: StudyRoomState = {
  roomId: null,
  roomName: null,
  participants: [],
};

export const loadStudyRoom = createAsyncThunk(
  "studyRoom/loadStudyRoom",
  async () => {
    let rooms = await listRooms();

    // TODO: TEMPORARY JOIN MVP ROOM FOR TRANSITION
    if (rooms.length === 0) {
      const joined = await joinRoom("BA3499ED"); // our beloved MVP room
      rooms = [joined];
    }

    const room = await getRoom(rooms[0]._id);
    return room;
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
    builder.addCase(loadStudyRoom.fulfilled, (state, action) => {
      state.roomId = action.payload.room._id;
      state.roomName = action.payload.room.name;
      state.participants = action.payload.members.map(normalizeParticipant);
    });
  },
});

export const { socketParticipants, socketUserJoined, socketUserLeft } =
  studyRoomSlice.actions;

export default studyRoomSlice.reducer;
