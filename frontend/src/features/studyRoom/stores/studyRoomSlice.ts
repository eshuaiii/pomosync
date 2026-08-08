import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

import type { Participant, Settings, RoomDetails } from "@/types/Room";
import { requireRoomId } from "@/shared/utils/apiUtils";
import { createAppThunk } from "@/app/store/createAppThunk";
import {
  createRoom,
  deleteRoom,
  getRoom,
  joinRoom,
  leaveRoom,
  removeMember,
  resetCode,
  transferHost,
  updateRoom,
  listRooms,
} from "../services/studyRoomApi";

type StudyRoomState = {
  roomId: string | null;
  roomName: string | null;
  roomCode: string | null;
  codeExpiresAt: string | null;
  participants: Participant[];
  memberDirectory: Record<string, Participant>;
  rooms: RoomDetails[];
  roomsStatus: "loading" | "error" | "idle";
  previousRoom: RoomDetails | null;
  connectionStatus: "connected" | "disconnected";
  hostId: string | null;
  hostControlsTimer: boolean;
  memberCount: number | null;
  maxMembers: number | null;
};

const initialState: StudyRoomState = {
  roomId: null,
  roomName: null,
  roomCode: null,
  codeExpiresAt: null,
  participants: [],
  memberDirectory: {},
  rooms: [],
  roomsStatus: "loading",
  previousRoom: null,
  connectionStatus: "connected",
  hostId: null,
  hostControlsTimer: false,
  memberCount: null,
  maxMembers: null,
};

export const fetchRooms = createAppThunk("studyRoom/fetchRooms", () =>
  listRooms()
);

// HomePage uses this, then navigates to /room/:roomId.
export const joinStudyRoom = createAppThunk(
  "studyRoom/joinStudyRoom",
  (code: string) => joinRoom(code),
  { silent: true }
);

export const createStudyRoom = createAppThunk(
  "studyRoom/createStudyRoom",
  (name?: string) => createRoom(name),
  { silent: true }
);

export const loadStudyRoom = createAppThunk(
  "studyRoom/loadStudyRoom",
  (roomId: string) => getRoom(roomId)
);

export const updateRoomSettings = createAppThunk(
  "studyRoom/updateRoomSettings",
  (updates: { name?: string; settings?: Partial<Settings> }, { getState }) => {
    const roomId = requireRoomId(getState);
    return updateRoom(roomId, updates);
  },
  { silent: true }
);

export const leaveStudyRoom = createAppThunk(
  "studyRoom/leaveStudyRoom",
  async (_, { getState }) => {
    const roomId = requireRoomId(getState);
    await leaveRoom(roomId);
  },
  { silent: true }
);

export const resetRoomCode = createAppThunk(
  "studyRoom/resetRoomCode",
  (_, { getState }) => {
    const roomId = requireRoomId(getState);
    return resetCode(roomId);
  },
  { silent: true }
);

export const kickMember = createAppThunk(
  "studyRoom/kickMember",
  async (userId: string, { getState }) => {
    const roomId = requireRoomId(getState);
    await removeMember(roomId, userId);
  }
);

export const transferHostDuties = createAppThunk(
  "studyRoom/transferHostDuties",
  async (newHostId: string, { getState }) => {
    const roomId = requireRoomId(getState);
    await transferHost(roomId, newHostId);
  }
);

export const deleteStudyRoom = createAppThunk(
  "studyRoom/deleteStudyRoom",
  async (_, { getState }) => {
    const roomId = requireRoomId(getState);
    await deleteRoom(roomId);
  },
  { silent: true }
);

function normalizeParticipant(p: Participant & { _id?: string }): Participant {
  return {
    userId: p.userId ?? p._id ?? "",
    name: p.name,
    username: p.username,
    profilePhoto: p.profilePhoto ?? null,
  };
}

function rememberMembers(
  directory: Record<string, Participant>,
  members: Participant[]
) {
  for (const member of members) {
    if (member.userId) directory[member.userId] = member;
  }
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
      rememberMembers(state.memberDirectory, state.participants);
    },
    socketUserJoined(
      state,
      action: PayloadAction<Participant & { _id?: string }>
    ) {
      const participant = normalizeParticipant(action.payload);
      rememberMembers(state.memberDirectory, [participant]);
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
    setConnectionStatus(
      state,
      action: PayloadAction<"connected" | "disconnected">
    ) {
      state.connectionStatus = action.payload;
    },
    socketHostTransferred(state, action: PayloadAction<{ newHostId: string }>) {
      state.hostId = action.payload.newHostId;
    },
    socketRoomUpdated(
      state,
      action: PayloadAction<{
        name?: string;
        settings?: Partial<Settings>;
        memberCount?: number;
        code?: string;
        codeExpiresAt?: string;
      }>
    ) {
      if (action.payload.name) state.roomName = action.payload.name;
      if (action.payload.settings?.hostControlsTimer !== undefined) {
        state.hostControlsTimer = action.payload.settings.hostControlsTimer;
      }
      if (action.payload.memberCount !== undefined) {
        state.memberCount = action.payload.memberCount;
      }
      if (action.payload.code) state.roomCode = action.payload.code;
      if (action.payload.codeExpiresAt) {
        state.codeExpiresAt = action.payload.codeExpiresAt;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      
      .addCase(fetchRooms.pending, (state) => {
        state.roomsStatus = "loading";
      })
      .addCase(fetchRooms.fulfilled, (state, action) => {
        state.rooms = action.payload;
        state.roomsStatus = "idle";
        state.previousRoom = action.payload[0] ?? null;
      })
      .addCase(fetchRooms.rejected, (state) => {
        state.roomsStatus = "error";
      })
      .addCase(resetRoomCode.fulfilled, (state, action) => {
        state.roomCode = action.payload.code;
        state.codeExpiresAt = action.payload.codeExpiresAt;
      })
      .addCase(loadStudyRoom.fulfilled, (state, action) => {
          state.roomId = action.payload.room._id;
          state.roomName = action.payload.room.name;
          state.roomCode = action.payload.room.code;
          state.codeExpiresAt = action.payload.room.codeExpiresAt ?? null;
          state.participants = action.payload.members.map(normalizeParticipant);
          state.memberDirectory = {};
          rememberMembers(state.memberDirectory, state.participants);
          const host = action.payload.room.hostId;
          state.hostId =
            typeof host === "string" ? host : host?._id ?? null;
          state.hostControlsTimer =
            action.payload.room.settings?.hostControlsTimer ?? false;
          state.memberCount = action.payload.members.length;
          state.maxMembers = action.payload.maxMembers ?? null;
      })
      .addCase(updateRoomSettings.fulfilled, (state, action) => {
        state.roomName = action.payload.name;
        state.roomCode = action.payload.code;
        state.hostControlsTimer =
          action.payload.settings?.hostControlsTimer ?? state.hostControlsTimer;
        });
  },
});

export const {
  socketParticipants,
  socketUserJoined,
  socketUserLeft,
  setConnectionStatus,
  socketHostTransferred,
  socketRoomUpdated,
} = studyRoomSlice.actions;

export default studyRoomSlice.reducer;
