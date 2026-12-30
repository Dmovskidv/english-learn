import { useSyncExternalStore } from 'react';

/**
 * Guest/Demo mode is a purely client-side, opt-in preview (spec §3.2).
 * Guests never call authenticated endpoints; demo data is static.
 */
const GUEST_KEY = 'guestMode';

let current = typeof localStorage !== 'undefined' && localStorage.getItem(GUEST_KEY) === 'true';
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): boolean {
  return current;
}

export function setGuestMode(value: boolean): void {
  current = value;
  localStorage.setItem(GUEST_KEY, String(value));
  listeners.forEach((listener) => listener());
}

export function useGuestMode(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot);
}
