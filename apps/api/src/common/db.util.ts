import { QueryFailedError } from 'typeorm';

/**
 * PostgreSQL unique-violation check (error code 23505). Used to map
 * unique-index races (concurrent inserts that passed the "check first"
 * step) onto 409 responses instead of a 500.
 */
export function isUniqueViolation(error: unknown): boolean {
  return error instanceof QueryFailedError && (error as { code?: string }).code === '23505';
}
