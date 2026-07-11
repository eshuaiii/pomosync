import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from "@reduxjs/toolkit";

import type { Participant, RoomDetails } from "@/types/Room";
import {
  createRoom,
  getRoom,
  joinRoom,
  listRooms,
} from "../services/studyRoomApi";

type StudyRoomState = {
  roomId: string | null;
  roomName: string | null;
  roomCode: string | null;
  participants: Participant[];
  previousRoom: RoomDetails | null;
};

const initialState: StudyRoomState = {
  roomId: null,
  roomName: null,
  roomCode: null,
  participants: [],
  previousRoom: null,
};

export const fetchRooms = createAsyncThunk(
  "studyRoom/fetchRooms",
  async (_, { rejectWithValue }) => {
    try {
      return await listRooms();
    } catch (err: any) {
      return rejectWithValue(err.message);
    }
  }
);

// HomePage uses this, then navigates to /room/:roomId.
export const joinStudyRoom = createAsyncThunk(
  "studyRoom/joinStudyRoom",
  async (code: string) => {
    return await joinRoom(code);
  }
);

// TODO: be able to handle name of room
export const createStudyRoom = createAsyncThunk(
  "studyRoom/createStudyRoom",
  async () => {
    return await createRoom();
  }
);

export const loadStudyRoom = createAsyncThunk(
  "studyRoom/loadStudyRoom",
  async (roomId: string) => {
    const room = await getRoom(roomId);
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
    builder
      .addCase(fetchRooms.fulfilled, (state, action) => {
        state.previousRoom = action.payload[0] ?? null;
      })
      .addCase(loadStudyRoom.fulfilled, (state, action) => {
        state.roomId = action.payload.room._id;
        state.roomName = action.payload.room.name;
        state.roomCode = action.payload.room.code;
        state.participants = action.payload.members.map(normalizeParticipant);
      });
  },
});

export const { socketParticipants, socketUserJoined, socketUserLeft } =
  studyRoomSlice.actions;

export default studyRoomSlice.reducer;
