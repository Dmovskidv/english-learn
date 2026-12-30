import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../users/user.entity';

export const WORD_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;
export const WORD_STATUSES = ['NEW', 'LEARNING', 'MASTERED'] as const;

export type WordLevel = (typeof WORD_LEVELS)[number];
export type WordStatus = (typeof WORD_STATUSES)[number];

@Entity('vocabulary')
@Index('UQ_vocabulary_user_normalized', ['userId', 'normalizedWord'], { unique: true })
@Index('IDX_vocabulary_user_created', ['userId', 'createdAt'])
@Index('IDX_vocabulary_user_status', ['userId', 'status'])
@Index('IDX_vocabulary_user_level', ['userId', 'level'])
export class Vocabulary {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'varchar', length: 100 })
  word!: string;

  /** Lowercased trimmed word — the per-user duplicate key (unique with userId). */
  @Column({ type: 'varchar', length: 100, name: 'normalized_word' })
  normalizedWord!: string;

  @Column({ type: 'varchar', length: 200 })
  translation!: string;

  @Column({ type: 'text', nullable: true })
  definition!: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  transcription!: string | null;

  @Column({ type: 'varchar', length: 50, name: 'part_of_speech', nullable: true })
  partOfSpeech!: string | null;

  @Column({ type: 'text', nullable: true })
  example!: string | null;

  @Column({ type: 'text', nullable: true, name: 'example_translation' })
  exampleTranslation!: string | null;

  @Column({ type: 'varchar', length: 2, nullable: true })
  level!: string | null;

  @Column({ type: 'varchar', length: 20, default: 'NEW' })
  status!: WordStatus;

  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz', name: 'updated_at' })
  updatedAt!: Date;
}
