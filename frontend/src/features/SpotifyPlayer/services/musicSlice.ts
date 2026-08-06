import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { createAppThunk } from "@/app/store/createAppThunk";
import { apiFetch } from "@/shared/utils/apiFetch";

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
  isPanelOpen: boolean;
}

const initialState: MusicState = {
  currentTrack: null,
  queue: [],
  isPlaying: false,
  isMuted: false,
  isLoaded: false,
  isPanelOpen: true,
};

type QueueResponse = {
  currentTrack: Track | null;
  queue: Track[];
  isPlaying: boolean;
};

export const fetchQueue = createAppThunk("music/fetchQueue", (roomId: string) =>
  apiFetch<QueueResponse>(`/rooms/${roomId}/music/queue`)
);

export const addToQueue = createAppThunk(
  "music/addToQueue",
  ({ roomId, trackId, uri }: { roomId: string; trackId: string; uri: string }) =>
    apiFetch(`/rooms/${roomId}/music/queue`, {
      method: "POST",
      body: JSON.stringify({ trackId, uri }),
    })
);

export const removeFromQueue = createAppThunk(
  "music/removeFromQueue",
  ({ roomId, trackId }: { roomId: string; trackId: string }) =>
    apiFetch(`/rooms/${roomId}/music/queue/${trackId}`, {
      method: "DELETE",
    })
);

export const reorderQueue = createAppThunk(
  "music/reorderQueue",
  ({ roomId, orderedTrackIds }: { roomId: string; orderedTrackIds: string[] }) =>
    apiFetch(`/rooms/${roomId}/music/queue/reorder`, {
      method: "PATCH",
      body: JSON.stringify({ orderedTrackIds }),
    })
);

export const controlPlayback = createAppThunk(
  "music/controlPlayback",
  ({
    roomId,
    action,
    endedTrackId,
  }: {
    roomId: string;
    action: "play" | "pause" | "skip";
    endedTrackId?: string;
  }) =>
    apiFetch(`/rooms/${roomId}/music/playback`, {
      method: "PATCH",
      body: JSON.stringify({ action, endedTrackId }),
    })
);

export const syncPlayback = createAppThunk(
  "music/syncPlayback",
  ({ roomId, deviceId }: { roomId: string; deviceId: string }) =>
    apiFetch(`/rooms/${roomId}/music/playback/sync`, {
      method: "PATCH",
      body: JSON.stringify({ deviceId }),
    })
);

const musicSlice = createSlice({
  name: "music",
  initialState,
  reducers: {
    toggleMute(state) {
      state.isMuted = !state.isMuted;
    },
    setMusicPanelOpen(state, action: PayloadAction<boolean>) {
      state.isPanelOpen = action.payload;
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

export const {
  toggleMute,
  setMusicPanelOpen,
  socketQueueUpdated,
  socketPlaybackUpdated,
} = musicSlice.actions;
export default musicSlice.reducer;
