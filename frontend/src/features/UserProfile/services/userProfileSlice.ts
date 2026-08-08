import { createSlice } from "@reduxjs/toolkit";
import { createAppThunk } from "@/app/store/createAppThunk";
import { type UserWithStats } from "@/types/UserProfile";
import { getUser } from "./usersApi";

interface UserProfileState {
  profile: UserWithStats | null;
  status: "idle" | "loading" | "succeeded" | "failed";
}

const initialState: UserProfileState = {
  profile: null,
  status: "idle",
};

export const fetchUserStats = createAppThunk(
  "userProfile/fetchUserStats",
  (userId: string) => getUser(userId)
);

const userProfileSlice = createSlice({
  name: "userProfile",
  initialState,
  reducers: {
    clearUserStats(state) {
      state.profile = null;
      state.status = "idle";
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUserStats.pending, (state) => {
        state.status = "loading";
      })
      .addCase(fetchUserStats.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.profile = action.payload;
      })
      .addCase(fetchUserStats.rejected, (state) => {
        state.status = "failed";
      });
  },
});

export const { clearUserStats } = userProfileSlice.actions;
export default userProfileSlice.reducer;
