import { Body, Controller, Inject, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { AuthUser } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AI_PROVIDER_TOKEN, type AIProvider } from './ai-provider';
import { GenerateVocabularyDto, EnrichWordDto } from './dto/generate-vocabulary.dto';

/**
 * AI generation is user-scoped and never persists anything by itself
 * (spec §6.7): generated entries are returned to the client and saved
 * only through the explicit vocabulary endpoints.
 */
@ApiTags('AI')
@ApiBearerAuth()
@Controller('ai/vocabulary')
@UseGuards(JwtAuthGuard)
export class AiController {
  constructor(
    @Inject(AI_PROVIDER_TOKEN)
    private readonly aiProvider: AIProvider,
  ) {}

  @Post('generate')
  async generate(
    @CurrentUser() _user: AuthUser,
    @Body() dto: GenerateVocabularyDto,
  ): Promise<{ items: Awaited<ReturnType<AIProvider['generateVocabulary']>> }> {
    const items = await this.aiProvider.generateVocabulary({
      count: dto.count,
      level: dto.level,
      topic: dto.topic,
      contentType: dto.contentType as 'word' | 'phrase',
    });
    return { items };
  }

  @Post('enrich')
  enrich(
    @CurrentUser() _user: AuthUser,
    @Body() dto: EnrichWordDto,
  ): Promise<Awaited<ReturnType<AIProvider['enrichWord']>>> {
    return this.aiProvider.enrichWord({ word: dto.word, translation: dto.translation });
  }
}
