import { createSlice } from "@reduxjs/toolkit";
import { createAppThunk } from "@/app/store/createAppThunk";
import { type LeaderboardEntry } from "@/types/Leaderboard";
import { getLeaderboard } from "./leaderboardApi";

interface LeaderboardState {
  entries: LeaderboardEntry[];
  status: "idle" | "loading" | "succeeded" | "failed"; // so we can action on depending on the status
}

const initialState: LeaderboardState = {
  entries: [],
  status: "idle",
};

export const fetchLeaderboard = createAppThunk(
  "leaderboard/fetchLeaderboard",
  () => getLeaderboard()
);

const leaderboardSlice = createSlice({
  name: "leaderboard",
  initialState,
  reducers: {
    clearLeaderboard(state) {
      state.entries = [];
      state.status = "idle";
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchLeaderboard.pending, (state) => {
        state.status = "loading";
      })
      .addCase(fetchLeaderboard.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.entries = action.payload;
      })
      .addCase(fetchLeaderboard.rejected, (state) => {
        state.status = "failed";
      });
  },
});

export const { clearLeaderboard } = leaderboardSlice.actions;
export default leaderboardSlice.reducer;
