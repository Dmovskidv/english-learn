import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../users/user.entity';

export const SESSION_MODES = ['en-ru', 'ru-en', 'multiple-choice'] as const;
export type SessionMode = (typeof SESSION_MODES)[number];

@Entity('learning_sessions')
@Index('IDX_learning_sessions_user_started', ['userId', 'startedAt'])
export class LearningSession {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'varchar', length: 20 })
  mode!: SessionMode;

  @Column({ type: 'int', name: 'total_questions' })
  totalQuestions!: number;

  @Column({ type: 'int', name: 'completed_questions', default: 0 })
  completedQuestions!: number;

  /** CORRECT + KNOWN (self-assessed) answers. */
  @Column({ type: 'int', name: 'correct_count', default: 0 })
  correctCount!: number;

  @Column({ type: 'int', name: 'incorrect_count', default: 0 })
  incorrectCount!: number;

  @CreateDateColumn({ type: 'timestamptz', name: 'started_at' })
  startedAt!: Date;

  @Column({ type: 'timestamptz', name: 'completed_at', nullable: true })
  completedAt!: Date | null;
}
