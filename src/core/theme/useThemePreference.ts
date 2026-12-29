import { useSyncExternalStore } from "react";

export type ThemePreference = "light" | "dark";

const STORAGE_KEY = "fasiti-theme";

const readStoredTheme = (): ThemePreference => {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "dark" ? "dark" : "light";
  } catch {
    // Storage can be blocked (private mode, disabled site data)
    return "light";
  }
};

/** One shared store, so every app screen sees the same choice at the same time. */
let current: ThemePreference = typeof window === "undefined" ? "light" : readStoredTheme();
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((listener) => listener());

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    // A null key means the whole storage was cleared
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    current = readStoredTheme();
    emit();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
};

const setTheme = (next: ThemePreference) => {
  current = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Not persisted when storage is blocked; the choice still applies for this visit
  }
  emit();
};

/**
 * The student's light/dark choice for the app, set in Settings > Appearance and remembered
 * in localStorage (`fasiti-theme`). Light until they choose. The app frame puts `dark` on
 * <html> (see Layout). Landing and auth pages are always light and do not read this.
 */
export const useThemePreference = () => {
  const theme = useSyncExternalStore(subscribe, () => current, () => "light" as ThemePreference);
  return { theme, setTheme };
};
