import {
  createSlice,
  createAsyncThunk,
  type PayloadAction,
} from "@reduxjs/toolkit";
import { BASE_API_URL } from "@/shared/utils/apiUtils";

export interface Track {
  trackId: string;
  title: string;
  artist: string;
  albumImage: string | null;
  uri: string;
  addedBy?: string;
  addedAt?: string;
}

interface MusicState {
  currentTrack: Track | null;
  queue: Track[];
  isPlaying: boolean;
  isMuted: boolean;
  isLoaded: boolean;
}

const initialState: MusicState = {
  currentTrack: null,
  queue: [],
  isPlaying: false,
  isMuted: false,
  isLoaded: false,
};

export const fetchQueue = createAsyncThunk(
  "music/fetchQueue",
  async (roomId: string, { rejectWithValue }) => {
    try {
      const res = await fetch(`${BASE_API_URL}/rooms/${roomId}/music/queue`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to fetch queue");
      return await res.json();
    } catch (err: any) {
      return rejectWithValue(err.message);
    }
  }
);

export const addToQueue = createAsyncThunk(
  "music/addToQueue",
  async (
    { roomId, trackId, uri }: { roomId: string; trackId: string; uri: string },
    { rejectWithValue }
  ) => {
    try {
      const res = await fetch(`${BASE_API_URL}/rooms/${roomId}/music/queue`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ trackId, uri }),
      });
      if (!res.ok) throw new Error("Failed to add track");
      return await res.json();
    } catch (err: any) {
      return rejectWithValue(err.message);
    }
  }
);

export const removeFromQueue = createAsyncThunk(
  "music/removeFromQueue",
  async (
    { roomId, trackId }: { roomId: string; trackId: string },
    { rejectWithValue }
  ) => {
    try {
      const res = await fetch(
        `${BASE_API_URL}/rooms/${roomId}/music/queue/${trackId}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );
      if (!res.ok) throw new Error("Failed to remove track");
      return await res.json();
    } catch (err: any) {
      return rejectWithValue(err.message);
    }
  }
);

export const reorderQueue = createAsyncThunk(
  "music/reorderQueue",
  async (
    { roomId, orderedTrackIds }: { roomId: string; orderedTrackIds: string[] },
    { rejectWithValue }
  ) => {
    try {
      const res = await fetch(
        `${BASE_API_URL}/rooms/${roomId}/music/queue/reorder`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ orderedTrackIds }),
        }
      );
      if (!res.ok) throw new Error("Failed to reorder queue");
      return await res.json();
    } catch (err: any) {
      return rejectWithValue(err.message);
    }
  }
);

export const controlPlayback = createAsyncThunk(
  "music/controlPlayback",
  async (
    { roomId, action }: { roomId: string; action: "play" | "pause" | "skip" },
    { rejectWithValue }
  ) => {
    try {
      const res = await fetch(
        `${BASE_API_URL}/rooms/${roomId}/music/playback`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ action }),
        }
      );
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error?.message ?? "Playback control failed");
      }
      return await res.json();
    } catch (err: any) {
      return rejectWithValue(err.message);
    }
  }
);

export const syncPlayback = createAsyncThunk(
  "music/syncPlayback",
  async (
    {
      roomId,
      deviceId,
    }: {
      roomId: string;
      deviceId: string;
    },
    { rejectWithValue }
  ) => {
    try {
      const res = await fetch(
        `${BASE_API_URL}/rooms/${roomId}/music/playback/sync`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            deviceId,
          }),
        }
      );

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error?.message ?? "Playback sync failed");
      }

      return await res.json();
    } catch (err: any) {
      return rejectWithValue(err.message);
    }
  }
);

const musicSlice = createSlice({
  name: "music",
  initialState,
  reducers: {
    toggleMute(state) {
      state.isMuted = !state.isMuted;
    },
    socketQueueUpdated(
      state,
      action: PayloadAction<{
        currentTrack: Track | null;
        queue: Track[];
        isPlaying: boolean;
      }>
    ) {
      state.currentTrack = action.payload.currentTrack;
      state.queue = action.payload.queue;
      state.isPlaying = action.payload.isPlaying;
      state.isLoaded = true;
    },
    socketPlaybackUpdated(
      state,
      action: PayloadAction<{
        isPlaying: boolean;
        currentTrack: Track | null;
      }>
    ) {
      state.isPlaying = action.payload.isPlaying;
      state.currentTrack = action.payload.currentTrack;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchQueue.fulfilled, (state, action) => {
      state.currentTrack = action.payload.currentTrack;
      state.queue = action.payload.queue;
      state.isPlaying = action.payload.isPlaying;
      state.isLoaded = true;
    });
  },
});

export const { toggleMute, socketQueueUpdated, socketPlaybackUpdated } =
  musicSlice.actions;
export default musicSlice.reducer;
