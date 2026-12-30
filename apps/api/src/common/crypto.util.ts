import { createHash } from 'node:crypto';

/** Hashes a value with SHA-256 (used for opaque refresh tokens at rest). */
export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}
