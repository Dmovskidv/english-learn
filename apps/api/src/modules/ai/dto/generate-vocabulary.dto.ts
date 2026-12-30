import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';
import { GENERATOR_CONTENT_TYPES, GENERATOR_TOPICS } from '../ai-provider';
import { WORD_LEVELS } from '../../vocabulary/vocabulary.entity';

export class GenerateVocabularyDto {
  @ApiProperty({ example: 5, minimum: 1, maximum: 10 })
  @Type(() => Number)
  @IsInt({ message: 'count must be an integer' })
  @Min(1, { message: 'count must be at least 1' })
  @Max(10, { message: 'count must be at most 10' })
  count!: number;

  @ApiProperty({ enum: WORD_LEVELS, example: 'B1' })
  @IsIn(WORD_LEVELS, { message: 'level must be one of A1, A2, B1, B2, C1, C2' })
  level!: string;

  /** One of the preset topics or a free-text custom topic. */
  @ApiProperty({ example: 'business', maxLength: 50 })
  @IsString()
  @MaxLength(50, { message: 'topic must be at most 50 characters long' })
  topic!: string;

  @ApiProperty({ enum: GENERATOR_CONTENT_TYPES, example: 'word' })
  @IsIn(GENERATOR_CONTENT_TYPES, { message: 'contentType must be word or phrase' })
  contentType!: string;
}

export class EnrichWordDto {
  @ApiProperty({ example: 'achieve', maxLength: 100 })
  @IsString()
  @MinLength(1, { message: 'word must not be empty' })
  @MaxLength(100, { message: 'word must be at most 100 characters long' })
  word!: string;

  @ApiPropertyOptional({ maxLength: 200 })
  @IsOptional()
  @IsString()
  @MaxLength(200, { message: 'translation must be at most 200 characters long' })
  translation?: string;
}

// Re-exported for Swagger/docs consumers.
export { GENERATOR_TOPICS, GENERATOR_CONTENT_TYPES };
