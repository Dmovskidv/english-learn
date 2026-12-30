import { describe, expect, it } from 'vitest';
import { buildQuestions, isAnswerCorrect, shuffle } from './study-engine';
import { demoVocabulary } from '../guest/demo-data';

describe('shuffle', () => {
  it('returns the same elements', () => {
    const result = shuffle([1, 2, 3, 4, 5]);
    expect([...result].sort()).toEqual([1, 2, 3, 4, 5]);
  });

  it('does not mutate the input', () => {
    const input = [1, 2, 3];
    shuffle(input);
    expect(input).toEqual([1, 2, 3]);
  });
});

describe('buildQuestions', () => {
  it('limits the deck to the requested count', () => {
    expect(buildQuestions(demoVocabulary, 'en-ru', 5)).toHaveLength(5);
    expect(buildQuestions(demoVocabulary, 'en-ru', 100)).toHaveLength(demoVocabulary.length);
  });

  it('en-ru shows the English word and hides the translation', () => {
    const [question] = buildQuestions([demoVocabulary[0]], 'en-ru', 1);
    expect(question?.prompt).toBe(demoVocabulary[0]?.word);
    expect(question?.answer).toBe(demoVocabulary[0]?.translation);
    expect(question?.options).toBeUndefined();
  });

  it('ru-en shows the translation and hides the word', () => {
    const [question] = buildQuestions([demoVocabulary[0]], 'ru-en', 1);
    expect(question?.prompt).toBe(demoVocabulary[0]?.translation);
    expect(question?.answer).toBe(demoVocabulary[0]?.word);
  });

  it('multiple-choice provides 4 unique options including the correct one', () => {
    const questions = buildQuestions(demoVocabulary, 'multiple-choice', 10);
    for (const question of questions) {
      expect(question.options).toHaveLength(4);
      expect(new Set(question.options).size).toBe(4);
      expect(question.options).toContain(question.answer);
    }
  });
});

describe('isAnswerCorrect', () => {
  const [question] = buildQuestions([demoVocabulary[0]], 'en-ru', 1);

  it('accepts the exact answer', () => {
    expect(isAnswerCorrect(question!, question!.answer)).toBe(true);
  });

  it('rejects a different answer', () => {
    expect(isAnswerCorrect(question!, 'wrong')).toBe(false);
  });
});
