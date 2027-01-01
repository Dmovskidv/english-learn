import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, In, Repository } from 'typeorm';
import { shuffle } from './shuffle.util';
import { isUniqueViolation } from '../../common/db.util';
import { LearningSession, SessionMode } from './learning-session.entity';
import { LearningAnswer, AnswerResult } from './learning-answer.entity';
import { StartSessionDto, SubmitAnswerDto } from './dto/study.dto';
import { nextStatusAfterAnswer, MASTERED_STREAK_THRESHOLD } from './status-transition';
import { Vocabulary, WordStatus } from '../vocabulary/vocabulary.entity';

export interface SessionQuestion {
  vocabularyId: string;
  /** en-ru / multiple-choice: the English word. */
  word?: string;
  /** ru-en: the Russian translation as the prompt. */
  translation?: string;
  /** multiple-choice only; the correct option is never included. */
  options?: string[];
}

export interface StartedSession {
  session: LearningSession;
  questions: SessionQuestion[];
}

const KNOWN_RESULTS: AnswerResult[] = ['KNOWN', 'CORRECT'];

@Injectable()
export class LearningService {
  constructor(
    @InjectRepository(LearningSession)
    private readonly sessions: Repository<LearningSession>,
    @InjectRepository(LearningAnswer)
    private readonly answers: Repository<LearningAnswer>,
    @InjectRepository(Vocabulary)
    private readonly vocabulary: Repository<Vocabulary>,
    private readonly dataSource: DataSource,
  ) {}

  async startSession(userId: string, dto: StartSessionDto): Promise<StartedSession> {
    const statuses = dto.statuses ?? (['NEW', 'LEARNING'] as WordStatus[]);

    const eligible = await this.vocabulary.find({
      where: { userId, status: In(statuses) },
      order: { createdAt: 'DESC' },
    });
    if (eligible.length === 0) {
      throw new BadRequestException('No vocabulary entries match the selected status filter');
    }

    const selected = shuffle(eligible).slice(0, dto.count ?? 10);
    const mode = dto.mode as SessionMode;

    let translationPool: string[] = [];
    if (mode === 'multiple-choice') {
      const allForUser = await this.vocabulary.find({
        where: { userId },
        select: { translation: true },
      });
      translationPool = allForUser.map((entry) => entry.translation);
    }

    const questions = selected.map((entry) => {
      switch (mode) {
        case 'en-ru':
          // Flashcard: the answer is included for the reveal (self-assessment).
          return { vocabularyId: entry.id, word: entry.word, translation: entry.translation };
        case 'ru-en':
          return { vocabularyId: entry.id, translation: entry.translation, word: entry.word };
        case 'multiple-choice':
          // The correct answer is NOT exposed; validated on submit.
          return {
            vocabularyId: entry.id,
            word: entry.word,
            options: shuffle([
              entry.translation,
              ...this.distractors(entry.translation, translationPool),
            ]),
          };
      }
    });

    const session = await this.sessions.save(
      this.sessions.create({
        userId,
        mode,
        totalQuestions: selected.length,
        completedQuestions: 0,
        correctCount: 0,
        incorrectCount: 0,
      }),
    );

    return { session, questions };
  }

  async getSummary(userId: string, sessionId: string): Promise<LearningSession> {
    const session = await this.sessions.findOne({ where: { id: sessionId, userId } });
    if (!session) {
      throw new NotFoundException('Study session not found');
    }
    return session;
  }

  async getAnswers(userId: string, sessionId: string): Promise<LearningAnswer[]> {
    const session = await this.getSummary(userId, sessionId);
    return this.answers.find({ where: { sessionId: session.id }, order: { createdAt: 'ASC' } });
  }

  async submitAnswer(userId: string, sessionId: string, dto: SubmitAnswerDto): Promise<{
    answer: LearningAnswer;
    session: LearningSession;
    correctAnswer?: string;
  }> {
    const session = await this.getSummary(userId, sessionId);
    if (session.completedAt) {
      throw new ConflictException('This session is already completed');
    }

    const entry = await this.vocabulary.findOne({
      where: { id: dto.vocabularyId, userId },
    });
    if (!entry) {
      throw new NotFoundException('Vocabulary entry not found');
    }

    const existing = await this.answers.findOne({
      where: { sessionId: session.id, vocabularyId: entry.id },
    });
    if (existing) {
      throw new ConflictException('An answer for this word is already submitted in this session');
    }

    let result: AnswerResult;
    let correctAnswer: string | undefined;

    if (dto.answerType === 'MULTIPLE_CHOICE') {
      if (dto.choice === undefined || dto.choice === '') {
        throw new BadRequestException('choice is required for MULTIPLE_CHOICE answers');
      }
      correctAnswer = entry.translation;
      // Server-side validation of the selected option (spec §6.3).
      result = dto.choice === entry.translation ? 'CORRECT' : 'INCORRECT';
    } else {
      if (dto.result === undefined) {
        throw new BadRequestException('result is required for SELF_ASSESSMENT answers');
      }
      result = dto.result as AnswerResult;
    }

    const answer = await this.dataSource.transaction(async (manager) => {
      // Re-read under a row lock: concurrent submits must serialize here,
      // otherwise the JS-side counters would silently lose updates.
      const locked = await manager.findOne(LearningSession, {
        where: { id: session.id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!locked) {
        throw new NotFoundException('Study session not found');
      }
      if (locked.completedAt) {
        throw new ConflictException('This session is already completed');
      }

      let saved: LearningAnswer;
      try {
        saved = await manager.save(
          manager.create(LearningAnswer, {
            sessionId: locked.id,
            userId,
            vocabularyId: entry.id,
            answerType: dto.answerType as LearningAnswer['answerType'],
            result,
          }),
        );
      } catch (error) {
        if (isUniqueViolation(error)) {
          // The pre-check above raced with a concurrent identical answer.
          throw new ConflictException(
            'An answer for this word is already submitted in this session',
          );
        }
        throw error;
      }

      // Status transition + session counters in the same transaction.
      const known = KNOWN_RESULTS.includes(result);
      const streak = known ? await this.countKnownStreak(manager, entry.id) : 0;
      const nextStatus = nextStatusAfterAnswer(entry.status, known, streak);
      if (nextStatus !== entry.status) {
        await manager.update(Vocabulary, { id: entry.id }, { status: nextStatus });
      }

      const completedQuestions = locked.completedQuestions + 1;
      const correctCount = locked.correctCount + (known ? 1 : 0);
      const incorrectCount = locked.incorrectCount + (known ? 0 : 1);
      await manager.update(
        LearningSession,
        { id: locked.id },
        {
          completedQuestions,
          correctCount,
          incorrectCount,
          completedAt: completedQuestions >= locked.totalQuestions ? new Date() : null,
        },
      );

      return saved;
    });

    const updatedSession = await this.getSummary(userId, session.id);
    return { answer, session: updatedSession, correctAnswer };
  }

  /** Length of the run of consecutive successful answers ending with the latest one. */
  private async countKnownStreak(
    manager: EntityManager,
    vocabularyId: string,
  ): Promise<number> {
    const recent = await manager.find(LearningAnswer, {
      where: { vocabularyId },
      order: { createdAt: 'DESC' },
      take: MASTERED_STREAK_THRESHOLD,
    });
    if (recent.length < MASTERED_STREAK_THRESHOLD) {
      return recent.length;
    }
    let streak = 0;
    for (const answer of recent) {
      if (!KNOWN_RESULTS.includes(answer.result)) break;
      streak++;
    }
    return streak;
  }

  private distractors(correctTranslation: string, pool: string[]): string[] {
    const unique = new Set<string>();
    for (const translation of shuffle(pool)) {
      if (translation !== correctTranslation && !unique.has(translation)) {
        unique.add(translation);
      }
      if (unique.size >= 3) break;
    }
    return [...unique];
  }
}
