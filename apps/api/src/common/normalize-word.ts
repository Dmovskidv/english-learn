/**
 * Normalized form of an English word/phrase used for per-user duplicate
 * detection (spec §6.2): trim whitespace and case-fold only.
 */
export function normalizeWord(value: string): string {
  return value.trim().toLowerCase();
}
