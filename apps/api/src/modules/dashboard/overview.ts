import type { LearningSession } from '../learning/learning-session.entity';
import type { Vocabulary } from '../vocabulary/vocabulary.entity';

/** Aggregated dashboard/statistics payload — computed only for the authenticated user. */
export interface DashboardOverview {
  words: {
    total: number;
    new: number;
    learning: number;
    mastered: number;
  };
  sessionsCompleted: number;
  answers: {
    /** KNOWN + CORRECT */
    known: number;
    /** UNKNOWN + INCORRECT */
    unknown: number;
  };
  recentSessions: Array<{
    id: string;
    mode: string;
    totalQuestions: number;
    completedQuestions: number;
    correctCount: number;
    incorrectCount: number;
    startedAt: string;
    completedAt: string | null;
  }>;
  recentWords: Array<{
    id: string;
    word: string;
    level: string | null;
    status: string;
    createdAt: string;
  }>;
}

export interface RawCountRow {
  key: string | null;
  count: string | number;
}

export function buildWordCounts(rows: RawCountRow[]): DashboardOverview['words'] {
  const byStatus = { NEW: 0, LEARNING: 0, MASTERED: 0 };
  for (const row of rows) {
    if (row.key === 'NEW' || row.key === 'LEARNING' || row.key === 'MASTERED') {
      byStatus[row.key] = Number(row.count);
    }
  }
  const total = byStatus.NEW + byStatus.LEARNING + byStatus.MASTERED;
  return {
    total,
    new: byStatus.NEW,
    learning: byStatus.LEARNING,
    mastered: byStatus.MASTERED,
  };
}

export function buildAnswerCounts(rows: RawCountRow[]): DashboardOverview['answers'] {
  let known = 0;
  let unknown = 0;
  for (const row of rows) {
    if (row.key === 'KNOWN' || row.key === 'CORRECT') known += Number(row.count);
    if (row.key === 'UNKNOWN' || row.key === 'INCORRECT') unknown += Number(row.count);
  }
  return { known, unknown };
}

export function buildOverview(input: {
  wordRows: RawCountRow[];
  answerRows: RawCountRow[];
  sessionsCompleted: number;
  recentSessions: LearningSession[];
  recentWords: Vocabulary[];
}): DashboardOverview {
  return {
    words: buildWordCounts(input.wordRows),
    sessionsCompleted: input.sessionsCompleted,
    answers: buildAnswerCounts(input.answerRows),
    recentSessions: input.recentSessions.map((session) => ({
      id: session.id,
      mode: session.mode,
      totalQuestions: session.totalQuestions,
      completedQuestions: session.completedQuestions,
      correctCount: session.correctCount,
      incorrectCount: session.incorrectCount,
      startedAt: session.startedAt.toISOString(),
      completedAt: session.completedAt ? session.completedAt.toISOString() : null,
    })),
    recentWords: input.recentWords.map((word) => ({
      id: word.id,
      word: word.word,
      level: word.level,
      status: word.status,
      createdAt: word.createdAt.toISOString(),
    })),
  };
}
