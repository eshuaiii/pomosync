import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  type UpdateUserPayload,
  type UserProfile,
  type UserWithStats,
} from "@/types/UserProfile";
import { setUserProfile } from "@/features/Auth/services/authSlice";
import type { RootState } from "@/app/store/store";
import { getUser, updateUser } from "./usersApi";

interface UserProfileState {
  profile: UserWithStats | null;
  status: "idle" | "loading" | "succeeded" | "failed";
  updateStatus: "idle" | "loading" | "succeeded" | "failed";
}

const initialState: UserProfileState = {
  profile: null,
  status: "idle",
  updateStatus: "idle",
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

export const updateUserProfile = createAsyncThunk(
  "userProfile/updateUserProfile",
  async (
    {
      userId,
      payload,
    }: { userId: string; payload: UpdateUserPayload },
    { dispatch, getState, rejectWithValue }
  ) => {
    try {
      const updated = await updateUser(userId, payload);

      // Keep auth.userProfile in sync so avatar/name update app-wide.
      const current = (getState() as RootState).auth.userProfile;
      if (current && current._id === userId) {
        const next: UserProfile = {
          ...current,
          name: updated.name,
          username: updated.username,
          profilePhoto: updated.profilePhoto,
        };
        dispatch(setUserProfile(next)); // there's a state that lives in Auth as well holding profile stuff
      }

      return updated;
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
      state.updateStatus = "idle";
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
      })
      .addCase(updateUserProfile.pending, (state) => {
        state.updateStatus = "loading";
      })
      .addCase(updateUserProfile.fulfilled, (state, action) => {
        state.updateStatus = "succeeded";
        if (state.profile) {
          state.profile = {
            ...state.profile,
            name: action.payload.name,
            username: action.payload.username,
            profilePhoto: action.payload.profilePhoto,
          };
        }
      })
      .addCase(updateUserProfile.rejected, (state) => {
        state.updateStatus = "failed";
      });
  },
});

export const { clearUserStats } = userProfileSlice.actions;
export default userProfileSlice.reducer;
