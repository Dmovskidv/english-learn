import type { WordStatus } from '../vocabulary/vocabulary.entity';

/**
 * LEARNING → MASTERED after this many consecutive successful answers
 * (self-assessed "I know" or correct multiple choice). Configurable constant,
 * no full SRS scheduling (spec §6.4).
 */
export const MASTERED_STREAK_THRESHOLD = 3;

/**
 * Pure status transition rule (spec §6.4):
 * - any answer on a NEW word moves it to LEARNING (success never masters instantly);
 * - repeated successes (streak including the current answer) move LEARNING → MASTERED;
 * - unknown answers never demote a MASTERED word.
 *
 * @param streak consecutive successful answers including the current one
 */
export function nextStatusAfterAnswer(
  current: WordStatus,
  known: boolean,
  streak: number,
): WordStatus {
  if (!known) {
    return current === 'NEW' ? 'LEARNING' : current;
  }
  if (current === 'NEW') {
    return 'LEARNING';
  }
  if (current === 'LEARNING' && streak >= MASTERED_STREAK_THRESHOLD) {
    return 'MASTERED';
  }
  return current;
}
