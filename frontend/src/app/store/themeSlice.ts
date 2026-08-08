import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type ThemeName = "green" | "pink" | "purple" | "blue";

/** Palettes are defined in themes.css; preview colours here drive the picker swatches. */
export const THEME_OPTIONS: {
  id: ThemeName;
  label: string;
  preview: { background: string; accent: string };
}[] = [
  {
    id: "green",
    label: "Green",
    preview: { background: "#edf1e5", accent: "#3e6b47" },
  },
  {
    id: "pink",
    label: "Pink",
    preview: { background: "#f6ecf0", accent: "#a84e71" },
  },
  {
    id: "purple",
    label: "Purple",
    preview: { background: "#efedf6", accent: "#6a51a3" },
  },
  {
    id: "blue",
    label: "Blue",
    preview: { background: "#e9eff5", accent: "#3a6390" },
  },
];

const STORAGE_KEY = "pomosync.theme";
const DEFAULT_THEME: ThemeName = "green";

function isThemeName(value: unknown): value is ThemeName {
  return THEME_OPTIONS.some((option) => option.id === value);
}

function applyTheme(theme: ThemeName) {
  document.documentElement.dataset.theme = theme;
}

function loadTheme(): ThemeName {
  let theme: ThemeName = DEFAULT_THEME;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (isThemeName(stored)) theme = stored;
  } catch {
    // localStorage unavailable; use the default theme
  }
  applyTheme(theme);
  return theme;
}

const themeSlice = createSlice({
  name: "theme",
  initialState: { current: loadTheme() },
  reducers: {
    setTheme(state, action: PayloadAction<ThemeName>) {
      state.current = action.payload;
      applyTheme(action.payload);
      try {
        localStorage.setItem(STORAGE_KEY, action.payload);
      } catch {
        return;
      }
    },
  },
});

export const { setTheme } = themeSlice.actions;
export default themeSlice.reducer;
