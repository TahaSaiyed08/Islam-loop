import { create } from "zustand";

export type ThemeMode = "light" | "dark" | "system";

const STORAGE_KEY = "the-roadmap-theme";

function applyThemeToDocument(mode: ThemeMode) {
  if (typeof document === "undefined") return;
  const prefersDark =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;
  const isDark = mode === "dark" || (mode === "system" && prefersDark);
  document.documentElement.classList.toggle("dark", isDark);
  document.documentElement.style.colorScheme = isDark ? "dark" : "light";
}

function readStoredTheme(): ThemeMode {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === "light" || raw === "dark" || raw === "system") return raw;
  } catch {
    // localStorage may be blocked
  }
  return "light";
}

function writeStoredTheme(mode: ThemeMode) {
  try {
    window.localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // localStorage may be blocked
  }
}

type ThemeStore = {
  mode: ThemeMode;
  ready: boolean;
  init: () => void;
  setMode: (mode: ThemeMode) => void;
  toggle: () => void;
};

export const useTheme = create<ThemeStore>((set, get) => ({
  mode: "light",
  ready: false,
  init: () => {
    if (get().ready) return;
    const stored = readStoredTheme();
    applyThemeToDocument(stored);
    set({ mode: stored, ready: true });
    if (typeof window !== "undefined") {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      const onChange = () => {
        if (get().mode === "system") applyThemeToDocument("system");
      };
      mq.addEventListener?.("change", onChange);
    }
  },
  setMode: (mode) => {
    writeStoredTheme(mode);
    applyThemeToDocument(mode);
    set({ mode, ready: true });
  },
  toggle: () => {
    const current = get().mode;
    const isCurrentlyDark =
      current === "dark" ||
      (current === "system" &&
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-color-scheme: dark)").matches);
    const next: ThemeMode = isCurrentlyDark ? "light" : "dark";
    writeStoredTheme(next);
    applyThemeToDocument(next);
    set({ mode: next, ready: true });
  },
}));
