import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Vocabulary } from '../vocabulary/vocabulary.entity';
import { LearningSession } from '../learning/learning-session.entity';
import { LearningAnswer } from '../learning/learning-answer.entity';
import { DashboardService } from './dashboard.service';
import { DashboardController } from './dashboard.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Vocabulary, LearningSession, LearningAnswer])],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
