import { useSyncExternalStore } from 'react';

export type Theme = 'light' | 'dark';

const THEMES: Theme[] = ['light', 'dark'];

const STORAGE_KEY = 'theme';

const listeners = new Set<() => void>();

function readStoredTheme(): Theme {
  const value = localStorage.getItem(STORAGE_KEY);
  return THEMES.find((item) => item === value) ?? 'light';
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Applies the theme by toggling the `.dark` class on <html>. */
export function applyTheme(theme: Theme): void {
  document.documentElement.classList.toggle('dark', theme === 'dark');
}

function setTheme(next: Theme): void {
  localStorage.setItem(STORAGE_KEY, next);
  applyTheme(next);
  for (const listener of listeners) listener();
}

/** Theme switching with persistence in localStorage. */
export function useTheme() {
  const theme = useSyncExternalStore(subscribe, readStoredTheme);
  return { theme, changeTheme: setTheme, themes: THEMES };
}
