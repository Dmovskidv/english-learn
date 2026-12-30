import type { DemoWord } from '../guest/demo-data';

export type StudyMode = 'en-ru' | 'ru-en' | 'multiple-choice';

export interface StudyQuestion {
  card: DemoWord;
  /** Prompt shown to the learner. */
  prompt: string;
  /** Hidden answer (flashcard reveal or correct option). */
  answer: string;
  /** Shuffled options for multiple-choice questions. */
  options?: string[];
}

/**
 * Builds a shuffled question deck. The answer never leaks into the question
 * payload for multiple-choice mode — options are precomputed and shuffled
 * client-side (the server enforces this for real sessions in Phase 4).
 */
export function buildQuestions(cards: DemoWord[], mode: StudyMode, count: number): StudyQuestion[] {
  const shuffled = shuffle([...cards]).slice(0, Math.min(count, cards.length));

  return shuffled.map((card) => {
    if (mode === 'en-ru') {
      return { card, prompt: card.word, answer: card.translation };
    }
    if (mode === 'ru-en') {
      return { card, prompt: card.translation, answer: card.word };
    }
    return {
      card,
      prompt: card.word,
      answer: card.translation,
      options: shuffle([
        card.translation,
        ...distractors(card, shuffled),
      ]),
    };
  });
}

function distractors(correct: DemoWord, deck: DemoWord[]): string[] {
  const unique = new Set<string>();
  for (const card of shuffle(deck.filter((c) => c.id !== correct.id))) {
    if (card.translation !== correct.translation && !unique.has(card.translation)) {
      unique.add(card.translation);
    }
    if (unique.size >= 3) {
      break;
    }
  }
  return [...unique];
}

export function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function isAnswerCorrect(question: StudyQuestion, answer: string): boolean {
  return answer === question.answer;
}
