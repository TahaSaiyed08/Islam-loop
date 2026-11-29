import { create } from "zustand";

export type ThemeMode = "light" | "dark" | "system";

const STORAGE_KEY = "the-roadmap-theme";

function getPrefersDark(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  );
}

function applyThemeToDocument(mode: ThemeMode, prefersDark = getPrefersDark()) {
  if (typeof document === "undefined") return;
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
  prefersDark: boolean;
  ready: boolean;
  init: () => void;
  setMode: (mode: ThemeMode) => void;
  toggle: () => void;
};

export const useTheme = create<ThemeStore>((set, get) => ({
  mode: "light",
  prefersDark: false,
  ready: false,
  init: () => {
    if (get().ready) return;
    const stored = readStoredTheme();
    const prefersDark = getPrefersDark();
    applyThemeToDocument(stored, prefersDark);
    set({ mode: stored, prefersDark, ready: true });
    if (typeof window !== "undefined") {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      const onChange = (e?: MediaQueryListEvent) => {
        const nextPrefers = e ? e.matches : mq.matches;
        set({ prefersDark: nextPrefers });
        if (get().mode === "system")
          applyThemeToDocument("system", nextPrefers);
      };
      mq.addEventListener?.("change", onChange);
    }
  },
  setMode: (mode) => {
    const prefersDark = getPrefersDark();
    writeStoredTheme(mode);
    applyThemeToDocument(mode, prefersDark);
    set({ mode, prefersDark, ready: true });
  },
  toggle: () => {
    const current = get().mode;
    const prefersDark = getPrefersDark();
    const isCurrentlyDark =
      current === "dark" || (current === "system" && prefersDark);
    const next: ThemeMode = isCurrentlyDark ? "light" : "dark";
    writeStoredTheme(next);
    applyThemeToDocument(next, prefersDark);
    set({ mode: next, prefersDark, ready: true });
  },
}));
