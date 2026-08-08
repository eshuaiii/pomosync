import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

import type { ChatMessage } from "@/types/ChatMessage";
import { requireRoomId } from "@/shared/utils/apiUtils";
import { createAppThunk } from "@/app/store/createAppThunk";
import { getMessages, sendMessage } from "./chatApi";

interface ChatState {
  messages: ChatMessage[];
  loadStatus: "idle" | "loading" | "error";
  isMinimized: boolean;
  unreadCount: number;
}

const initialState: ChatState = {
  messages: [],
  loadStatus: "loading",
  isMinimized: false,
  unreadCount: 0,
};

function upsertMessage(state: ChatState, message: ChatMessage): boolean {
  const exists = state.messages.some((m) => m.messageId === message.messageId);
  if (!exists) {
    state.messages.push(message);
  }
  return !exists;
}

export const loadMessages = createAppThunk(
  "chat/loadMessages",
  async (_, { getState }) => {
    const roomId = requireRoomId(getState);
    return await getMessages(roomId);
  }
);

export const postMessage = createAppThunk(
  "chat/postMessage",
  async (args: { body: string }, { getState }) => {
    const roomId = requireRoomId(getState);
    return await sendMessage(roomId, args.body);
  },
  { silent: true }
);

const chatSlice = createSlice({
  name: "chat",
  initialState,
  reducers: {
    socketMessageReceived(state, action: PayloadAction<ChatMessage>) {
      const added = upsertMessage(state, action.payload);
      if (added && state.isMinimized) {
        state.unreadCount += 1;
      }
    },
    setChatMinimized(state, action: PayloadAction<boolean>) {
      state.isMinimized = action.payload;
      if (!action.payload) {
        state.unreadCount = 0;
      }
    },
    clearMessages(state) {
      state.messages = [];
      state.unreadCount = 0;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadMessages.pending, (state) => {
        if (state.messages.length === 0) state.loadStatus = "loading";
      })
      .addCase(loadMessages.fulfilled, (state, action) => {
        state.loadStatus = "idle";
        state.messages = action.payload;
      })
      .addCase(loadMessages.rejected, (state) => {
        state.loadStatus = "error";
      })
      .addCase(postMessage.fulfilled, (state, action) => {
        upsertMessage(state, action.payload);
      });
  },
});

export const { socketMessageReceived, setChatMinimized, clearMessages } =
  chatSlice.actions;
export default chatSlice.reducer;
