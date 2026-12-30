import { WORD_LEVELS } from '../vocabulary/vocabulary.entity';

/** Topics offered by the AI generator UI (plus free-text "custom"). */
export const GENERATOR_TOPICS = [
  'business',
  'daily',
  'technology',
  'travel',
  'education',
  'work',
] as const;

export const GENERATOR_CONTENT_TYPES = ['word', 'phrase'] as const;
export type GeneratorContentType = (typeof GENERATOR_CONTENT_TYPES)[number];

export interface GenerateVocabularyInput {
  count: number;
  level: string;
  topic: string;
  contentType: GeneratorContentType;
}

export interface EnrichWordInput {
  word: string;
  translation?: string;
}

/** A structured vocabulary suggestion produced by an AI provider. */
export interface GeneratedVocabularyItem {
  word: string;
  translation: string;
  definition: string;
  transcription: string;
  partOfSpeech: string;
  example: string;
  exampleTranslation: string;
  level: string;
}

/**
 * Provider abstraction (spec §6.7). Implementations: MockAIProvider (MVP) and
 * OpenAIProvider (real integration, enabled later via configuration).
 */
export interface AIProvider {
  generateVocabulary(input: GenerateVocabularyInput): Promise<GeneratedVocabularyItem[]>;
  enrichWord(input: EnrichWordInput): Promise<GeneratedVocabularyItem>;
}

export const AI_PROVIDER_TOKEN = Symbol('AI_PROVIDER');

export const LEVEL_VALUES = WORD_LEVELS;
