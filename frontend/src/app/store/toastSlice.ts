import { createSlice, nanoid, type PayloadAction } from "@reduxjs/toolkit";

export type ToastSeverity = "error" | "success" | "info";

export interface Toast {
  id: string;
  message: string;
  severity: ToastSeverity;
}

interface ToastState {
  items: Toast[];
}

const initialState: ToastState = {
  items: [],
};

const MAX_TOASTS = 3;

const toastSlice = createSlice({
  name: "toasts",
  initialState,
  reducers: {
    showToast: {
      reducer(state, action: PayloadAction<Toast>) {
        if (state.items.some((t) => t.message === action.payload.message)) {
          return;
        }
        state.items.push(action.payload);
        if (state.items.length > MAX_TOASTS) {
          state.items.shift();
        }
      },
      prepare(message: string, severity: ToastSeverity = "error") {
        return { payload: { id: nanoid(), message, severity } };
      },
    },
    dismissToast(state, action: PayloadAction<string>) {
      state.items = state.items.filter((t) => t.id !== action.payload);
    },
  },
});

export const { showToast, dismissToast } = toastSlice.actions;
export default toastSlice.reducer;
