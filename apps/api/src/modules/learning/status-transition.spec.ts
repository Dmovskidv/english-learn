import { MASTERED_STREAK_THRESHOLD, nextStatusAfterAnswer } from './status-transition';
import { shuffle } from './shuffle.util';

describe('nextStatusAfterAnswer', () => {
  it('moves NEW to LEARNING on both success and failure (never straight to MASTERED)', () => {
    expect(nextStatusAfterAnswer('NEW', true, 1)).toBe('LEARNING');
    expect(nextStatusAfterAnswer('NEW', true, MASTERED_STREAK_THRESHOLD)).toBe('LEARNING');
    expect(nextStatusAfterAnswer('NEW', false, 0)).toBe('LEARNING');
  });

  it('masters a LEARNING word after the configured streak of successes', () => {
    expect(nextStatusAfterAnswer('LEARNING', true, MASTERED_STREAK_THRESHOLD - 1)).toBe('LEARNING');
    expect(nextStatusAfterAnswer('LEARNING', true, MASTERED_STREAK_THRESHOLD)).toBe('MASTERED');
    expect(nextStatusAfterAnswer('LEARNING', true, MASTERED_STREAK_THRESHOLD + 5)).toBe('MASTERED');
  });

  it('keeps LEARNING on failures and short streaks', () => {
    expect(nextStatusAfterAnswer('LEARNING', false, 0)).toBe('LEARNING');
    expect(nextStatusAfterAnswer('LEARNING', true, 1)).toBe('LEARNING');
  });

  it('never demotes a MASTERED word', () => {
    expect(nextStatusAfterAnswer('MASTERED', false, 0)).toBe('MASTERED');
    expect(nextStatusAfterAnswer('MASTERED', true, 1)).toBe('MASTERED');
  });
});

describe('shuffle', () => {
  it('keeps all elements and does not mutate the source', () => {
    const input = [1, 2, 3, 4];
    const result = shuffle(input);
    expect([...result].sort()).toEqual([1, 2, 3, 4]);
    expect(input).toEqual([1, 2, 3, 4]);
  });
});
