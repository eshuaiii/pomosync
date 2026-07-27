import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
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

export const fetchUserStats = createAsyncThunk(
  "userProfile/fetchUserStats",
  async (userId: string, { rejectWithValue }) => {
    try {
      return await getUser(userId);
    } catch (err: any) {
      return rejectWithValue(err.message);
    }
  }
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
