import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { SESSION_MODES } from '../learning-session.entity';
import { ANSWER_TYPES } from '../learning-answer.entity';
import { WORD_STATUSES } from '../../vocabulary/vocabulary.entity';

export class StartSessionDto {
  @ApiProperty({ enum: SESSION_MODES, example: 'en-ru' })
  @IsIn(SESSION_MODES, { message: 'mode must be one of en-ru, ru-en, multiple-choice' })
  mode!: string;

  @ApiPropertyOptional({ default: 10, minimum: 1, maximum: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'count must be an integer' })
  @Min(1, { message: 'count must be at least 1' })
  @Max(50, { message: 'count must be at most 50' })
  count?: number = 10;

  @ApiPropertyOptional({ enum: WORD_STATUSES, isArray: true })
  @IsOptional()
  @IsArray({ message: 'statuses must be an array' })
  @ArrayMinSize(1, { message: 'statuses must not be empty' })
  @ArrayMaxSize(WORD_STATUSES.length, { message: 'statuses has too many items' })
  @IsIn(WORD_STATUSES, { each: true, message: 'each status must be one of NEW, LEARNING, MASTERED' })
  statuses?: string[];
}

export class SubmitAnswerDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4', { message: 'vocabularyId must be a valid UUID' })
  vocabularyId!: string;

  @ApiProperty({ enum: ANSWER_TYPES })
  @IsIn(ANSWER_TYPES, { message: 'answerType must be one of SELF_ASSESSMENT, MULTIPLE_CHOICE' })
  answerType!: string;

  /** Self-assessment result (required for SELF_ASSESSMENT). */
  @ApiPropertyOptional({ enum: ['KNOWN', 'UNKNOWN'] })
  @IsOptional()
  @IsIn(['KNOWN', 'UNKNOWN'], { message: 'result must be one of KNOWN, UNKNOWN' })
  result?: string;

  /** The selected option (required for MULTIPLE_CHOICE; validated server-side). */
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  choice?: string;
}
