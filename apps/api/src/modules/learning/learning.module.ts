import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LearningSession } from './learning-session.entity';
import { LearningAnswer } from './learning-answer.entity';
import { LearningService } from './learning.service';
import { LearningController } from './learning.controller';
import { Vocabulary } from '../vocabulary/vocabulary.entity';

@Module({
  imports: [TypeOrmModule.forFeature([LearningSession, LearningAnswer, Vocabulary])],
  controllers: [LearningController],
  providers: [LearningService],
})
export class LearningModule {}
