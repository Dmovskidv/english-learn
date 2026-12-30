/**
 * Parses a duration string like "15m", "30d", "12h", "45s" into milliseconds.
 */
export function parseDurationToMs(value: string): number {
  const match = /^(\d+)([smhd])$/.exec(value.trim());
  if (!match) {
    throw new Error(`Invalid duration: "${value}" (expected e.g. "15m", "30d")`);
  }
  const amount = parseInt(match[1], 10);
  const unitMs: number | undefined = { s: 1_000, m: 60_000, h: 3_600_000, d: 86_400_000 }[match[2]];
  if (unitMs === undefined) {
    throw new Error(`Invalid duration: "${value}" (expected e.g. "15m", "30d")`);
  }
  return amount * unitMs;
}
