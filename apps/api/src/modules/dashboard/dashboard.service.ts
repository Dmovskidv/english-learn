import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LearningSession } from '../learning/learning-session.entity';
import { LearningAnswer } from '../learning/learning-answer.entity';
import { Vocabulary } from '../vocabulary/vocabulary.entity';
import { buildOverview, type DashboardOverview, type RawCountRow } from './overview';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Vocabulary)
    private readonly vocabulary: Repository<Vocabulary>,
    @InjectRepository(LearningSession)
    private readonly sessions: Repository<LearningSession>,
    @InjectRepository(LearningAnswer)
    private readonly answers: Repository<LearningAnswer>,
  ) {}

  /** All aggregates are scoped by the authenticated user's id. */
  async getOverview(userId: string): Promise<DashboardOverview> {
    const wordRows: RawCountRow[] = await this.vocabulary
      .createQueryBuilder('entry')
      .select('entry.status', 'key')
      .addSelect('COUNT(*)', 'count')
      .where('entry.userId = :userId', { userId })
      .groupBy('entry.status')
      .getRawMany();

    const answerRows: RawCountRow[] = await this.answers
      .createQueryBuilder('answer')
      .select('answer.result', 'key')
      .addSelect('COUNT(*)', 'count')
      .where('answer.userId = :userId', { userId })
      .groupBy('answer.result')
      .getRawMany();

    const sessionsCompleted = await this.sessions
      .createQueryBuilder('session')
      .where('session.userId = :userId', { userId })
      .andWhere('session.completedAt IS NOT NULL')
      .getCount();

    const recentSessions = await this.sessions.find({
      where: { userId },
      order: { startedAt: 'DESC' },
      take: 5,
    });

    const recentWords = await this.vocabulary.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: 5,
    });

    return buildOverview({ wordRows, answerRows, sessionsCompleted, recentSessions, recentWords });
  }
}
