import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from "@reduxjs/toolkit";
import { type UserProfile } from "@/types/UserProfile";
import { getMe, login, logout, signup } from "./authApi";
import {
  changePassword,
  deleteAccount,
  updateProfile,
  type ProfileUpdate,
} from "./userApi";

interface AuthState {
  userProfile: UserProfile | null;
}

const initialState: AuthState = {
  userProfile: null,
};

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

export const updateUserProfile = createAsyncThunk(
  "auth/updateUserProfile",
  async (updates: ProfileUpdate, { getState, rejectWithValue }) => {
    try {
      const userId = (
        getState() as { auth: { userProfile: UserProfile | null } }
      ).auth.userProfile?._id;
      if (!userId) throw new Error("Not authenticated");
      return await updateProfile(userId, updates);
    } catch (err: any) {
      return rejectWithValue(err.message);
    }
  }
);

export const changeUserPassword = createAsyncThunk(
  "auth/changeUserPassword",
  async (
    args: { currentPassword: string; newPassword: string },
    { getState, rejectWithValue }
  ) => {
    try {
      const userId = (
        getState() as { auth: { userProfile: UserProfile | null } }
      ).auth.userProfile?._id;
      if (!userId) throw new Error("Not authenticated");
      await changePassword(userId, args.currentPassword, args.newPassword);
    } catch (err: any) {
      return rejectWithValue(err.message);
    }
  }
);

export const deleteUserAccount = createAsyncThunk(
  "auth/deleteUserAccount",
  async (_, { getState, rejectWithValue }) => {
    try {
      const userId = (
        getState() as { auth: { userProfile: UserProfile | null } }
      ).auth.userProfile?._id;
      if (!userId) throw new Error("Not authenticated");
      await deleteAccount(userId);
    } catch (err: any) {
      return rejectWithValue(err.message);
    }
  }
);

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
      })
      .addCase(updateUserProfile.fulfilled, (state, action) => {
        if (state.userProfile) {
          state.userProfile = {
            ...state.userProfile,
            name: action.payload.name,
            username: action.payload.username,
            email: action.payload.email,
            profilePhoto: action.payload.profilePhoto,
          };
        }
      })
      .addCase(deleteUserAccount.fulfilled, (state) => {
        state.userProfile = null;
      });
  },
});

export const { setUserProfile, clearUserProfile } = authSlice.actions;
export default authSlice.reducer;
