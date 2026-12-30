import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { WORD_LEVELS, WORD_STATUSES } from '../vocabulary.entity';

export class CreateVocabularyDto {
  @ApiProperty({ example: 'achieve', maxLength: 100 })
  @IsString()
  @MinLength(1, { message: 'word must not be empty' })
  @MaxLength(100, { message: 'word must be at most 100 characters long' })
  word!: string;

  @ApiProperty({ example: 'достигать', maxLength: 200 })
  @IsString()
  @MinLength(1, { message: 'translation must not be empty' })
  @MaxLength(200, { message: 'translation must be at most 200 characters long' })
  translation!: string;

  @ApiPropertyOptional({ maxLength: 2000 })
  @IsOptional()
  @IsString()
  @MaxLength(2000, { message: 'definition must be at most 2000 characters long' })
  definition?: string;

  @ApiPropertyOptional({ example: '/əˈtʃiːv/', maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100, { message: 'transcription must be at most 100 characters long' })
  transcription?: string;

  @ApiPropertyOptional({ example: 'verb', maxLength: 50 })
  @IsOptional()
  @IsString()
  @MaxLength(50, { message: 'partOfSpeech must be at most 50 characters long' })
  partOfSpeech?: string;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'example must be at most 500 characters long' })
  example?: string;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'exampleTranslation must be at most 500 characters long' })
  exampleTranslation?: string;

  @ApiPropertyOptional({ enum: WORD_LEVELS })
  @IsOptional()
  @IsIn(WORD_LEVELS, { message: 'level must be one of A1, A2, B1, B2, C1, C2' })
  level?: string;
}

export class UpdateVocabularyDto extends PartialType(CreateVocabularyDto) {
  @ApiPropertyOptional({ enum: WORD_STATUSES })
  @IsOptional()
  @IsIn(WORD_STATUSES, { message: 'status must be one of NEW, LEARNING, MASTERED' })
  status?: string;
}

export const VOCABULARY_SORT_FIELDS = ['createdAt', 'word', 'level', 'status'] as const;
export type VocabularySortField = (typeof VOCABULARY_SORT_FIELDS)[number];

export class ListVocabularyQueryDto {
  @ApiPropertyOptional({ example: 'run' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ enum: WORD_STATUSES })
  @IsOptional()
  @IsIn(WORD_STATUSES, { message: 'status filter must be one of NEW, LEARNING, MASTERED' })
  status?: string;

  @ApiPropertyOptional({ enum: WORD_LEVELS })
  @IsOptional()
  @IsIn(WORD_LEVELS, { message: 'level filter must be one of A1, A2, B1, B2, C1, C2' })
  level?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'page must be an integer' })
  @Min(1, { message: 'page must be at least 1' })
  page?: number = 1;

  @ApiPropertyOptional({ default: 20, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'limit must be an integer' })
  @Min(1, { message: 'limit must be at least 1' })
  @Max(100, { message: 'limit must be at most 100' })
  limit?: number = 20;

  @ApiPropertyOptional({ enum: VOCABULARY_SORT_FIELDS, default: 'createdAt' })
  @IsOptional()
  @IsIn(VOCABULARY_SORT_FIELDS, { message: 'sortBy must be one of createdAt, word, level, status' })
  sortBy?: VocabularySortField = 'createdAt';

  @ApiPropertyOptional({ enum: ['ASC', 'DESC'], default: 'DESC' })
  @IsOptional()
  @IsIn(['ASC', 'DESC'], { message: 'sortOrder must be ASC or DESC' })
  sortOrder?: 'ASC' | 'DESC' = 'DESC';
}
