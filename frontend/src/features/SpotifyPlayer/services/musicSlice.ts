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

export interface PlaylistContext {
  uri: string;
  name: string;
  image: string | null;
}

interface MusicState {
  currentTrack: Track | null;
  queue: Track[];
  context: PlaylistContext | null;
  isPlaying: boolean;
  isMuted: boolean;
  isLoaded: boolean;
  isPanelOpen: boolean;
  isDeafened: boolean;
}

const initialState: MusicState = {
  currentTrack: null,
  queue: [],
  context: null,
  isPlaying: false,
  isMuted: false,
  isLoaded: false,
  isPanelOpen: true,
  isDeafened: false,
};

type QueueResponse = {
  currentTrack: Track | null;
  queue: Track[];
  context: PlaylistContext | null;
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
    playlistId,
  }: {
    roomId: string;
    action: "play" | "pause" | "skip" | "playlist";
    endedTrackId?: string;
    playlistId?: string;
  }) =>
    apiFetch(`/rooms/${roomId}/music/playback`, {
      method: "PATCH",
      body: JSON.stringify({ action, endedTrackId, playlistId }),
    })
);

export const syncPlayback = createAppThunk(
  "music/syncPlayback",
  ({ roomId, deviceId }: { roomId: string; deviceId: string }) =>
    apiFetch(`/rooms/${roomId}/music/playback/sync`, {
      method: "PATCH",
      body: JSON.stringify({ deviceId }),
    }),
  { silent: true }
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
    setDeafened(state, action: PayloadAction<boolean>) {
      state.isDeafened = action.payload;
    },
    socketQueueUpdated(
      state,
      action: PayloadAction<{
        currentTrack: Track | null;
        queue: Track[];
        context?: PlaylistContext | null;
        isPlaying: boolean;
      }>
    ) {
      state.currentTrack = action.payload.currentTrack;
      state.queue = action.payload.queue;
      state.context = action.payload.context ?? null;
      state.isPlaying = action.payload.isPlaying;
      state.isLoaded = true;
    },
    socketPlaybackUpdated(
      state,
      action: PayloadAction<{
        isPlaying: boolean;
        currentTrack: Track | null;
        context?: PlaylistContext | null;
      }>
    ) {
      state.isPlaying = action.payload.isPlaying;
      state.currentTrack = action.payload.currentTrack;
      state.context = action.payload.context ?? null;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchQueue.fulfilled, (state, action) => {
      state.currentTrack = action.payload.currentTrack;
      state.queue = action.payload.queue;
      state.context = action.payload.context ?? null;
      state.isPlaying = action.payload.isPlaying;
      state.isLoaded = true;
    });
  },
});

export const {
  toggleMute,
  setMusicPanelOpen,
  setDeafened,
  socketQueueUpdated,
  socketPlaybackUpdated,
} = musicSlice.actions;
export default musicSlice.reducer;
