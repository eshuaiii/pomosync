import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { fetchAudioToken } from "./audioApi";
import { requireRoomId } from "@/shared/utils/apiUtils";

export interface AudioParticipantState {
  userId: string;
  name: string;
  isMuted: boolean;
  isSpeaking: boolean;
  isLocal: boolean;
}

interface AudioState {
  isInCall: boolean;
  isMuted: boolean;
  participants: AudioParticipantState[];
  token: string | null;
  livekitUrl: string | null;
  error: string | null;
  isConnecting: boolean;
}

const initialState: AudioState = {
  isInCall: false,
  isMuted: false,
  participants: [],
  token: null,
  livekitUrl: null,
  error: null,
  isConnecting: false,
};

export const fetchToken = createAsyncThunk(
  "audio/fetchToken",
  async (_, { getState, rejectWithValue }) => {
    try {
      const roomId = requireRoomId(getState);
      return await fetchAudioToken(roomId);
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

const audioSlice = createSlice({
  name: "audio",
  initialState,
  reducers: {
    setInCall(state, action) {
      state.isInCall = action.payload;
    },
    setMuted(state, action) {
      state.isMuted = action.payload;
    },
    setParticipants(state, action) {
      state.participants = action.payload;
    },
    updateParticipant(state, action) {
      const index = state.participants.findIndex(
        (p) => p.userId === action.payload.userId
      );
      if (index !== -1) {
        state.participants[index] = {
          ...state.participants[index],
          ...action.payload,
        };
      }
    },
    addParticipant(state, action) {
      const exists = state.participants.some(
        (p) => p.userId === action.payload.userId
      );
      if (!exists) {
        state.participants.push(action.payload);
      }
    },
    removeParticipant(state, action) {
      state.participants = state.participants.filter(
        (p) => p.userId !== action.payload
      );
    },
    resetAudio() {
      return initialState;
    },
    setIsConnecting(state, action) {
      state.isConnecting = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchToken.fulfilled, (state, action) => {
      state.token = action.payload.token;
      state.livekitUrl = action.payload.livekitUrl;
      state.error = null;
    });
    builder.addCase(fetchToken.rejected, (state, action) => {
      state.error = action.payload as string;
    });
  },
});

export const {
  setInCall,
  setMuted,
  setParticipants,
  updateParticipant,
  addParticipant,
  removeParticipant,
  resetAudio,
  setIsConnecting,
} = audioSlice.actions;

export default audioSlice.reducer;
