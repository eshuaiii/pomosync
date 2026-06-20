// authSlice.ts - to store the user profile state

import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from "@reduxjs/toolkit";
import { type UserProfile } from "@/types/Userprofile";
import { getMe, login, logout, signup } from "./authApi";

interface AuthState {
  userProfile: UserProfile | null;
}

const initialState: AuthState = {
  userProfile: null,
};

// Thunks
export const loginUser = createAsyncThunk(
  "auth/loginUser",
  async (
    credentials: { email: string; password: string },
    { rejectWithValue }
  ) => {
    try {
      return await login(credentials.email, credentials.password);
    } catch (err: any) {
      return rejectWithValue(err.message);
    }
  }
);

export const signupUser = createAsyncThunk(
  "auth/signupUser",
  async (
    credentials: {
      name: string;
      email: string;
      username: string;
      password: string;
    },
    { rejectWithValue }
  ) => {
    try {
      return await signup(
        credentials.name,
        credentials.email,
        credentials.username,
        credentials.password
      );
    } catch (err: any) {
      return rejectWithValue(err.message);
    }
  }
);

export const logoutUser = createAsyncThunk(
  "auth/logoutUser",
  async (_, { rejectWithValue }) => {
    try {
      await logout();
    } catch (err: any) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchMe = createAsyncThunk("auth/fetchMe", async () => {
  return await getMe();
});

// Slice
const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setUserProfile(state, action: PayloadAction<UserProfile>) {
      state.userProfile = action.payload;
    },
    clearUserProfile(state) {
      state.userProfile = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.fulfilled, (state, action) => {
        state.userProfile = action.payload;
      })
      .addCase(signupUser.fulfilled, (state, action) => {
        state.userProfile = action.payload;
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.userProfile = null;
      })
      .addCase(fetchMe.fulfilled, (state, action) => {
        state.userProfile = action.payload;
      });
  },
});

export const { setUserProfile, clearUserProfile } = authSlice.actions;
export default authSlice.reducer;
