import { describe, expect, it } from 'vitest';
import { demoVocabulary, demoStats } from './demo-data';

describe('demo vocabulary', () => {
  it('has unique ids and unique words', () => {
    expect(new Set(demoVocabulary.map((w) => w.id)).size).toBe(demoVocabulary.length);
    expect(new Set(demoVocabulary.map((w) => w.word)).size).toBe(demoVocabulary.length);
  });

  it('has all required fields on every entry', () => {
    for (const word of demoVocabulary) {
      expect(word.word).toBeTruthy();
      expect(word.translation).toBeTruthy();
      expect(word.definition).toBeTruthy();
      expect(word.transcription).toMatch(/^\//);
      expect(word.example).toBeTruthy();
      expect(word.exampleTranslation).toBeTruthy();
      expect(word.level).toMatch(/^[ABC][12]$/);
      expect(['NEW', 'LEARNING', 'MASTERED']).toContain(word.status);
    }
  });

  it('covers several CEFR levels', () => {
    expect(new Set(demoVocabulary.map((w) => w.level)).size).toBeGreaterThanOrEqual(3);
  });

  it('demo stats match the vocabulary', () => {
    expect(demoStats.totalWords).toBe(demoVocabulary.length);
    expect(demoStats.newWords).toBe(demoVocabulary.filter((w) => w.status === 'NEW').length);
    expect(demoStats.learningWords).toBe(demoVocabulary.filter((w) => w.status === 'LEARNING').length);
    expect(demoStats.masteredWords).toBe(demoVocabulary.filter((w) => w.status === 'MASTERED').length);
  });
});
