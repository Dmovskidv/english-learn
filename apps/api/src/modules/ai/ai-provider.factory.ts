import { ServiceUnavailableException } from '@nestjs/common';
import type { AIProvider } from './ai-provider';
import { MockAIProvider } from './mock-ai.provider';

export interface AiProviderConfig {
  AI_PROVIDER?: string;
  OPENAI_API_KEY?: string;
  OPENAI_MODEL?: string;
}

/**
 * Stub for the real provider. The MVP ships mock mode only (spec §6.7); the
 * OpenAI integration is implemented behind this same interface when enabled.
 */
export class OpenAIProvider implements AIProvider {
  constructor(
    private readonly apiKey: string,
    private readonly model?: string,
  ) {}

  async generateVocabulary(): Promise<never> {
    throw new ServiceUnavailableException(
      'The OpenAI provider is not implemented in the MVP. Set AI_PROVIDER=mock to use the mock provider.',
    );
  }

  async enrichWord(): Promise<never> {
    return this.generateVocabulary();
  }
}

/**
 * Selects the AI provider from configuration. A real provider selected
 * without credentials fails loudly (spec §6.7).
 */
export function createAiProvider(config: AiProviderConfig): AIProvider {
  const providerName = (config.AI_PROVIDER ?? 'mock').trim().toLowerCase();

  if (providerName === 'mock') {
    return new MockAIProvider();
  }

  if (providerName === 'openai') {
    if (!config.OPENAI_API_KEY || config.OPENAI_API_KEY.trim() === '') {
      throw new Error(
        'AI_PROVIDER=openai but OPENAI_API_KEY is not configured. Add the API key or set AI_PROVIDER=mock.',
      );
    }
    return new OpenAIProvider(config.OPENAI_API_KEY, config.OPENAI_MODEL);
  }

  throw new Error(
    `Unknown AI_PROVIDER "${providerName}". Supported values: mock, openai.`,
  );
}
