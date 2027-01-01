import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { normalizeWord } from '../../common/normalize-word';
import { isUniqueViolation } from '../../common/db.util';
import {
  CreateVocabularyDto,
  ListVocabularyQueryDto,
  UpdateVocabularyDto,
  VocabularySortField,
} from './dto/vocabulary.dto';
import { Vocabulary } from './vocabulary.entity';

export interface VocabularyPage {
  items: Vocabulary[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

/** Whitelisted entity columns for user-supplied sortBy — never interpolate the raw input. */
const SORT_COLUMNS: Record<VocabularySortField, string> = {
  createdAt: 'entry.createdAt',
  word: 'entry.word',
  level: 'entry.level',
  status: 'entry.status',
};

@Injectable()
export class VocabularyService {
  constructor(
    @InjectRepository(Vocabulary)
    private readonly vocabularyRepo: Repository<Vocabulary>,
  ) {}

  /** All queries are scoped by the owner id — ownership is enforced here, not in the UI. */
  async list(userId: string, query: ListVocabularyQueryDto): Promise<VocabularyPage> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const qb = this.vocabularyRepo
      .createQueryBuilder('entry')
      .where('entry.userId = :userId', { userId });

    if (query.search) {
      // Escape LIKE wildcards so user input is matched literally.
      const pattern = `%${query.search.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
      qb.andWhere('(entry.word ILIKE :pattern OR entry.translation ILIKE :pattern)', { pattern });
    }
    if (query.status) {
      qb.andWhere('entry.status = :status', { status: query.status });
    }
    if (query.level) {
      qb.andWhere('entry.level = :level', { level: query.level });
    }

    const sortBy = query.sortBy ?? 'createdAt';
    const sortOrder = query.sortOrder ?? 'DESC';
    qb.orderBy(SORT_COLUMNS[sortBy], sortOrder);

    const [items, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return { items, total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) };
  }

  async getOne(userId: string, id: string): Promise<Vocabulary> {
    const entry = await this.vocabularyRepo.findOne({ where: { id, userId } });
    if (!entry) {
      throw new NotFoundException('Vocabulary entry not found');
    }
    return entry;
  }

  async create(userId: string, dto: CreateVocabularyDto): Promise<Vocabulary> {
    const normalizedWord = normalizeWord(dto.word);
    await this.assertNoDuplicate(userId, normalizedWord);

    const entry = this.vocabularyRepo.create({
      userId,
      word: dto.word.trim(),
      normalizedWord,
      translation: dto.translation.trim(),
      definition: dto.definition ?? null,
      transcription: dto.transcription ?? null,
      partOfSpeech: dto.partOfSpeech ?? null,
      example: dto.example ?? null,
      exampleTranslation: dto.exampleTranslation ?? null,
      level: dto.level ?? null,
      status: 'NEW',
    });
    try {
      return await this.vocabularyRepo.save(entry);
    } catch (error) {
      if (isUniqueViolation(error)) {
        // Concurrent create raced past assertNoDuplicate: the unique index won.
        throw new ConflictException('This word is already in your vocabulary');
      }
      throw error;
    }
  }

  async update(userId: string, id: string, dto: UpdateVocabularyDto): Promise<Vocabulary> {
    const entry = await this.getOne(userId, id);

    if (dto.word !== undefined) {
      const normalizedWord = normalizeWord(dto.word);
      await this.assertNoDuplicate(userId, normalizedWord, id);
      entry.word = dto.word.trim();
      entry.normalizedWord = normalizedWord;
    }
    if (dto.translation !== undefined) {
      entry.translation = dto.translation.trim();
    }
    if (dto.definition !== undefined) entry.definition = dto.definition;
    if (dto.transcription !== undefined) entry.transcription = dto.transcription;
    if (dto.partOfSpeech !== undefined) entry.partOfSpeech = dto.partOfSpeech;
    if (dto.example !== undefined) entry.example = dto.example;
    if (dto.exampleTranslation !== undefined) entry.exampleTranslation = dto.exampleTranslation;
    if (dto.level !== undefined) entry.level = dto.level;
    if (dto.status !== undefined) entry.status = dto.status as Vocabulary['status'];

    try {
      return await this.vocabularyRepo.save(entry);
    } catch (error) {
      if (isUniqueViolation(error)) {
        // Concurrent update raced past assertNoDuplicate: the unique index won.
        throw new ConflictException('This word is already in your vocabulary');
      }
      throw error;
    }
  }

  async remove(userId: string, id: string): Promise<void> {
    const result = await this.vocabularyRepo.delete({ id, userId });
    if (!result.affected) {
      throw new NotFoundException('Vocabulary entry not found');
    }
  }

  /** Duplicate detection is scoped to the same user (spec §6.2). */
  private async assertNoDuplicate(
    userId: string,
    normalizedWord: string,
    excludeId?: string,
  ): Promise<void> {
    const existing = await this.vocabularyRepo.findOne({
      where: { userId, normalizedWord },
    });
    if (existing && existing.id !== excludeId) {
      throw new ConflictException('This word is already in your vocabulary');
    }
  }
}
