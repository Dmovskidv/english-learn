import {
  buildAnswerCounts,
  buildOverview,
  buildWordCounts,
} from './overview';

const asEntity = <T>(value: object): T => value as T;

describe('buildWordCounts', () => {
  it('aggregates statuses and computes the total', () => {
    const counts = buildWordCounts([
      { key: 'NEW', count: '3' },
      { key: 'LEARNING', count: 2 },
      { key: 'MASTERED', count: '1' },
      { key: 'UNKNOWN-GARBAGE', count: '99' }, // defensive: ignored
    ]);
    expect(counts).toEqual({ total: 6, new: 3, learning: 2, mastered: 1 });
  });

  it('returns zeros for an empty vocabulary', () => {
    expect(buildWordCounts([])).toEqual({ total: 0, new: 0, learning: 0, mastered: 0 });
  });
});

describe('buildAnswerCounts', () => {
  it('merges KNOWN+CORRECT and UNKNOWN+INCORRECT', () => {
    const counts = buildAnswerCounts([
      { key: 'KNOWN', count: '4' },
      { key: 'CORRECT', count: 6 },
      { key: 'UNKNOWN', count: '1' },
      { key: 'INCORRECT', count: 3 },
      { key: 'GARBAGE', count: '10' }, // defensive: ignored
    ]);
    expect(counts).toEqual({ known: 10, unknown: 4 });
  });

  it('returns zeros without answers', () => {
    expect(buildAnswerCounts([])).toEqual({ known: 0, unknown: 0 });
  });
});

describe('buildOverview', () => {
  it('maps recent sessions and words with ISO dates', () => {
    const overview = buildOverview({
      wordRows: [{ key: 'NEW', count: '2' }],
      answerRows: [{ key: 'CORRECT', count: '5' }],
      sessionsCompleted: 1,
      recentSessions: [
        asEntity({
          id: 's1',
          mode: 'en-ru',
          totalQuestions: 2,
          completedQuestions: 2,
          correctCount: 1,
          incorrectCount: 1,
          startedAt: new Date('2026-12-30T10:00:00Z'),
          completedAt: new Date('2026-12-30T10:05:00Z'),
        }),
      ],
      recentWords: [
        asEntity({
          id: 'w1',
          word: 'achieve',
          level: 'B1',
          status: 'NEW',
          createdAt: new Date('2026-12-30T09:00:00Z'),
        }),
      ],
    });

    expect(overview.words).toEqual({ total: 2, new: 2, learning: 0, mastered: 0 });
    expect(overview.sessionsCompleted).toBe(1);
    expect(overview.answers).toEqual({ known: 5, unknown: 0 });
    expect(overview.recentSessions[0]).toMatchObject({ id: 's1', mode: 'en-ru', completedAt: '2026-12-30T10:05:00.000Z' });
    expect(overview.recentWords[0]).toMatchObject({ id: 'w1', word: 'achieve', createdAt: '2026-12-30T09:00:00.000Z' });
  });
});
