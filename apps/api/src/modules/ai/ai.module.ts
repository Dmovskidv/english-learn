import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AI_PROVIDER_TOKEN, type AIProvider } from './ai-provider';
import { createAiProvider } from './ai-provider.factory';
import { AiController } from './ai.controller';

@Module({
  controllers: [AiController],
  providers: [
    {
      provide: AI_PROVIDER_TOKEN,
      inject: [ConfigService],
      useFactory: (config: ConfigService): AIProvider =>
        createAiProvider({
          AI_PROVIDER: config.get<string>('AI_PROVIDER'),
          OPENAI_API_KEY: config.get<string>('OPENAI_API_KEY'),
          OPENAI_MODEL: config.get<string>('OPENAI_MODEL'),
        }),
    },
  ],
})
export class AiModule {}
