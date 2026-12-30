import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { LearningSession } from './learning-session.entity';
import { Vocabulary } from '../vocabulary/vocabulary.entity';

export const ANSWER_TYPES = ['SELF_ASSESSMENT', 'MULTIPLE_CHOICE'] as const;
export type AnswerType = (typeof ANSWER_TYPES)[number];

export const ANSWER_RESULTS = ['KNOWN', 'UNKNOWN', 'CORRECT', 'INCORRECT'] as const;
export type AnswerResult = (typeof ANSWER_RESULTS)[number];

@Entity('learning_answers')
// One answer per word per session.
@Index('UQ_learning_answers_session_vocab', ['sessionId', 'vocabularyId'], { unique: true })
// Streak/status-transition lookups go by vocabulary, newest first.
@Index('IDX_learning_answers_vocab_created', ['vocabularyId', 'createdAt'])
export class LearningAnswer {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', name: 'session_id' })
  sessionId!: string;

  @ManyToOne(() => LearningSession, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'session_id' })
  session!: LearningSession;

  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  /**
   * Nullable with ON DELETE SET NULL: deleting a vocabulary entry keeps the
   * historical answer snapshot (spec §8.4).
   */
  @Column({ type: 'uuid', name: 'vocabulary_id', nullable: true })
  vocabularyId!: string | null;

  @ManyToOne(() => Vocabulary, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'vocabulary_id' })
  vocabulary!: Vocabulary | null;

  @Column({ type: 'varchar', length: 20, name: 'answer_type' })
  answerType!: AnswerType;

  @Column({ type: 'varchar', length: 20 })
  result!: AnswerResult;

  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' })
  createdAt!: Date;
}
