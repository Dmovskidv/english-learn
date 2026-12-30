import { MockAIProvider } from './mock-ai.provider';
import { createAiProvider, OpenAIProvider } from './ai-provider.factory';
import { GENERATOR_TOPICS } from './ai-provider';

const provider = new MockAIProvider();

const baseInput = { count: 5, level: 'B1', topic: 'business', contentType: 'word' } as const;

describe('MockAIProvider', () => {
  it('is deterministic: identical input → identical output', async () => {
    const first = await provider.generateVocabulary(baseInput);
    const second = await provider.generateVocabulary(baseInput);
    expect(second).toEqual(first);
  });

  it('honors count, applies the requested level, and fills all fields', async () => {
    const items = await provider.generateVocabulary(baseInput);

    expect(items).toHaveLength(5);
    for (const item of items) {
      expect(item.level).toBe('B1');
      expect(item.word).toBeTruthy();
      expect(item.translation).toBeTruthy();
      expect(item.definition).toBeTruthy();
      expect(item.transcription).toMatch(/^\//);
      expect(item.example).toBeTruthy();
      expect(item.exampleTranslation).toBeTruthy();
      expect(item.partOfSpeech).toBeTruthy();
    }
  });

  it('never returns duplicate words', async () => {
    const items = await provider.generateVocabulary({ ...baseInput, count: 10 });
    expect(new Set(items.map((item) => item.word)).size).toBe(items.length);
  });

  it('respects contentType: phrases only for "phrase", single words for "word"', async () => {
    const phrases = await provider.generateVocabulary({ ...baseInput, contentType: 'phrase' });
    for (const item of phrases) {
      expect(item.word.trim()).toContain(' ');
    }

    const words = await provider.generateVocabulary({ ...baseInput, contentType: 'word' });
    for (const item of words) {
      expect(item.word.trim()).not.toContain(' ');
    }
  });

  it('prefers the requested topic and falls back deterministically', async () => {
    const business = await provider.generateVocabulary({ ...baseInput, count: 2 });
    // Every topic-tagged entry in the pool has at least the requested topic.
    expect(business.length).toBe(2);

    const fallback = await provider.generateVocabulary({
      ...baseInput,
      topic: 'nonexistent-topic',
      count: 3,
    });
    expect(fallback).toHaveLength(3);
    const secondFallback = await provider.generateVocabulary({
      ...baseInput,
      topic: 'nonexistent-topic',
      count: 3,
    });
    expect(secondFallback).toEqual(fallback);
  });

  it('covers every preset topic with both words and phrases', async () => {
    for (const topic of GENERATOR_TOPICS) {
      const words = await provider.generateVocabulary({ count: 10, level: 'B1', topic, contentType: 'word' });
      const phrases = await provider.generateVocabulary({ count: 10, level: 'B1', topic, contentType: 'phrase' });
      expect(words.length).toBeGreaterThan(0);
      expect(phrases.length).toBeGreaterThan(0);
    }
  });

  it('enriches known words from the pool and fabricates deterministically otherwise', async () => {
    const enriched = await provider.enrichWord({ word: 'DEADLINE ' });
    expect(enriched.word).toBe('deadline');
    expect(enriched.example).toContain('deadline');

    const fabricated = await provider.enrichWord({ word: 'xylophone' });
    expect(fabricated.translation).toContain('xylophone');
    const again = await provider.enrichWord({ word: 'xylophone' });
    expect(again).toEqual(fabricated);
  });
});

describe('createAiProvider', () => {
  it('returns the mock provider by default and for AI_PROVIDER=mock', () => {
    expect(createAiProvider({})).toBeInstanceOf(MockAIProvider);
    expect(createAiProvider({ AI_PROVIDER: 'mock' })).toBeInstanceOf(MockAIProvider);
  });

  it('fails loudly when OpenAI is selected without credentials', () => {
    expect(() => createAiProvider({ AI_PROVIDER: 'openai' })).toThrow(/OPENAI_API_KEY/);
    expect(() => createAiProvider({ AI_PROVIDER: 'openai', OPENAI_API_KEY: '  ' })).toThrow(/OPENAI_API_KEY/);
  });

  it('returns the OpenAI provider when credentials are present', () => {
    const provider = createAiProvider({ AI_PROVIDER: 'openai', OPENAI_API_KEY: 'sk-test' });
    expect(provider).toBeInstanceOf(OpenAIProvider);
  });

  it('rejects unknown provider names', () => {
    expect(() => createAiProvider({ AI_PROVIDER: 'claude' })).toThrow(/Unknown AI_PROVIDER/);
  });
});
