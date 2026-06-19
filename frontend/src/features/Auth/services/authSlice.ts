// authSlice.ts - to store the user profile state

import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from "@reduxjs/toolkit";
import { type UserProfile } from "@/types/UserProfile";
import { getMe, login, logout, signup } from "./AuthApi";

interface AuthState {
  userProfile: UserProfile | null;
}

const initialState: AuthState = {
  userProfile: null,
};

// Thunks
export const loginUser = createAsyncThunk(
  "auth/loginUser",
  async (credentials: { email: string; password: string }) => {
    const user = await login(credentials.email, credentials.password);
    return user; // => becomes action.payload once fulfilled
  },
);

export const signupUser = createAsyncThunk(
  "auth/signupUser",
  async (credentials: {
    name: string;
    email: string;
    username: string;
    password: string;
  }) => {
    const user = await signup(
      credentials.name,
      credentials.email,
      credentials.username,
      credentials.password,
    );
    return user; // => becomes action.payload once fulfilled
  },
);

export const logoutUser = createAsyncThunk("auth/logoutUser", async () => {
  await logout();
});

export const fetchMe = createAsyncThunk("auth/fetchMe", async () => {
  const user = await getMe();
  return user;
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
    builder.addCase(
      loginUser.fulfilled,
      (state, action: PayloadAction<UserProfile>) => {
        state.userProfile = action.payload;
      },
    );
    builder.addCase(
      signupUser.fulfilled,
      (state, action: PayloadAction<UserProfile>) => {
        state.userProfile = action.payload;
      },
    );
    builder.addCase(logoutUser.fulfilled, (state) => {
      state.userProfile = null;
    });
    builder.addCase(
      fetchMe.fulfilled,
      (state, action: PayloadAction<UserProfile>) => {
        console.log("fetchMe fulfilled, payload:", action.payload); // TODO: remove
        state.userProfile = action.payload;
      },
    );
    /*
        TODO: add error handling:
        extraReducers: (builder) => {
    builder
        .addCase(fetchBooks.pending, (state) => {
            state.status = "loading";
            state.error = null;        // clear old errors on new attempt
        })
        .addCase(fetchBooks.fulfilled, (state, action) => {
            state.status = "idle";
            state.books = action.payload;
        })
        .addCase(fetchBooks.rejected, (state, action) => {
            state.status = "error";
            state.error = action.error.message ?? "Something went wrong";
        });
}
        */
  },
});

export const { setUserProfile, clearUserProfile } = authSlice.actions;
export default authSlice.reducer;
