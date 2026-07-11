import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from "@reduxjs/toolkit";

import type { ChatMessage } from "@/types/ChatMessage";
import { requireRoomId } from "@/shared/utils/apiUtils";
import { getMessages, sendMessage } from "./chatApi";

interface ChatState {
  messages: ChatMessage[];
}

const initialState: ChatState = {
  messages: [],
};

function upsertMessage(state: ChatState, message: ChatMessage) {
  const exists = state.messages.some((m) => m.messageId === message.messageId);
  if (!exists) {
    state.messages.push(message);
  }
}

export const loadMessages = createAsyncThunk(
  "chat/loadMessages",
  async (_, { getState }) => {
    const roomId = requireRoomId(getState);
    return await getMessages(roomId);
  }
);

export const postMessage = createAsyncThunk(
  "chat/postMessage",
  async (args: { body: string }, { getState }) => {
    const roomId = requireRoomId(getState);
    return await sendMessage(roomId, args.body);
  }
);

const chatSlice = createSlice({
  name: "chat",
  initialState,
  reducers: {
    socketMessageReceived(state, action: PayloadAction<ChatMessage>) {
      upsertMessage(state, action.payload);
    },
    clearMessages(state) {
      state.messages = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadMessages.fulfilled, (state, action) => {
        state.messages = action.payload;
      })
      .addCase(postMessage.fulfilled, (state, action) => {
        upsertMessage(state, action.payload);
      });
  },
});

export const { socketMessageReceived, clearMessages } = chatSlice.actions;
export default chatSlice.reducer;
