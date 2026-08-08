import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { type UserProfile } from "@/types/UserProfile";
import { createAppThunk } from "@/app/store/createAppThunk";
import { getMe, login, logout, signup } from "./authApi";
import {
  changePassword,
  deleteAccount,
  deletePhoto,
  updateProfile,
  uploadPhoto,
  type ProfileUpdate,
} from "./userApi";

interface AuthState {
  userProfile: UserProfile | null;
}

const initialState: AuthState = {
  userProfile: null,
};

export const loginUser = createAppThunk(
  "auth/loginUser",
  (credentials: { email: string; password: string }) =>
    login(credentials.email, credentials.password),
  { silent: true }
);

export const signupUser = createAppThunk(
  "auth/signupUser",
  (credentials: {
    name: string;
    email: string;
    username: string;
    password: string;
  }) =>
    signup(
      credentials.name,
      credentials.email,
      credentials.username,
      credentials.password
    ),
  { silent: true }
);

export const logoutUser = createAppThunk("auth/logoutUser", () => logout());

export const fetchMe = createAppThunk("auth/fetchMe", () => getMe(), {
  silent: true,
});

function requireUserId(getState: () => unknown): string {
  const userId = (getState() as { auth: AuthState }).auth.userProfile?._id;
  if (!userId) throw new Error("Not authenticated");
  return userId;
}

export const updateUserProfile = createAppThunk(
  "auth/updateUserProfile",
  (updates: ProfileUpdate, { getState }) =>
    updateProfile(requireUserId(getState), updates),
  { silent: true }
);

export const uploadUserPhoto = createAppThunk(
  "auth/uploadUserPhoto",
  (file: File, { getState }) => uploadPhoto(requireUserId(getState), file),
  { silent: true }
);

export const removeUserPhoto = createAppThunk(
  "auth/removeUserPhoto",
  (_, { getState }) => deletePhoto(requireUserId(getState)),
  { silent: true }
);

export const changeUserPassword = createAppThunk(
  "auth/changeUserPassword",
  async (
    args: { currentPassword: string; newPassword: string },
    { getState }
  ) => {
    await changePassword(
      requireUserId(getState),
      args.currentPassword,
      args.newPassword
    );
  },
  { silent: true }
);

export const deleteUserAccount = createAppThunk(
  "auth/deleteUserAccount",
  async (_, { getState }) => {
    await deleteAccount(requireUserId(getState));
  },
  { silent: true }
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
      .addCase(uploadUserPhoto.fulfilled, (state, action) => {
        if (state.userProfile) {
          state.userProfile.profilePhoto = action.payload.profilePhoto;
        }
      })
      .addCase(removeUserPhoto.fulfilled, (state, action) => {
        if (state.userProfile) {
          state.userProfile.profilePhoto = action.payload.profilePhoto;
        }
      })
      .addCase(deleteUserAccount.fulfilled, (state) => {
        state.userProfile = null;
      });
  },
});

export const { setUserProfile, clearUserProfile } = authSlice.actions;
export default authSlice.reducer;
