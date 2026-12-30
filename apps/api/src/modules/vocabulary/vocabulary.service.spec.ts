import { ConflictException, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { VocabularyService } from './vocabulary.service';
import { CreateVocabularyDto, UpdateVocabularyDto } from './dto/vocabulary.dto';
import { Vocabulary } from './vocabulary.entity';

function createRepoMock() {
  const entries: Vocabulary[] = [];
  let nextId = 1;
  return {
    entries,
    findOne: jest.fn(async ({ where }: { where: Partial<Vocabulary> }) => {
      return (
        entries.find(
          (e) =>
            (!where.id || e.id === where.id) &&
            (!where.userId || e.userId === where.userId) &&
            (!where.normalizedWord || e.normalizedWord === where.normalizedWord),
        ) ?? null
      );
    }),
    create: jest.fn((input: Partial<Vocabulary>) =>
      ({
        id: `entry-${nextId++}`,
        createdAt: new Date(),
        updatedAt: new Date(),
        ...input,
      }) as Vocabulary,
    ),
    save: jest.fn(async (entity: Vocabulary) => {
      const existing = entries.findIndex((e) => e.id === entity.id);
      if (existing >= 0) entries[existing] = entity;
      else entries.push(entity);
      return entity;
    }),
    delete: jest.fn(async (criteria: { id: string; userId: string }) => {
      const index = entries.findIndex(
        (e) => e.id === criteria.id && e.userId === criteria.userId,
      );
      if (index >= 0) {
        entries.splice(index, 1);
        return { affected: 1 };
      }
      return { affected: 0 };
    }),
  };
}

const userIdA = 'user-a';
const userIdB = 'user-b';

function createService(repo = createRepoMock()) {
  return { service: new VocabularyService(repo as never as Repository<Vocabulary>), repo };
}

const createDto: CreateVocabularyDto = {
  word: '  Achieve ',
  translation: ' достигать ',
} as CreateVocabularyDto;

describe('VocabularyService', () => {
  it('normalizes the word and trims input on create', async () => {
    const { service, repo } = createService();

    const entry = await service.create(userIdA, createDto);

    expect(entry.word).toBe('Achieve');
    expect(entry.normalizedWord).toBe('achieve');
    expect(entry.translation).toBe('достигать');
    expect(entry.status).toBe('NEW');
    expect(entry.userId).toBe(userIdA);
    expect(repo.entries).toHaveLength(1);
  });

  it('rejects a duplicate for the same user (case-insensitive)', async () => {
    const { service } = createService();
    await service.create(userIdA, createDto);

    await expect(
      service.create(userIdA, { ...createDto, word: 'ACHIEVE' } as CreateVocabularyDto),
    ).rejects.toThrow(ConflictException);
  });

  it('allows the same word for a different user', async () => {
    const { service, repo } = createService();
    await service.create(userIdA, createDto);

    const entryB = await service.create(userIdB, createDto);

    expect(entryB.userId).toBe(userIdB);
    expect(repo.entries).toHaveLength(2);
  });

  it('recomputes normalization on update and blocks duplicating another entry', async () => {
    const { service } = createService();
    const first = await service.create(userIdA, createDto);
    await service.create(userIdA, { ...createDto, word: 'borrow' } as CreateVocabularyDto);

    // Renaming to a brand-new word works and re-normalizes.
    const renamed = await service.update(userIdA, first.id, {
      word: '  IMPROVE ',
    } as UpdateVocabularyDto);
    expect(renamed.normalizedWord).toBe('improve');

    // Renaming to an existing word of the same user is rejected.
    await expect(
      service.update(userIdA, first.id, { word: 'BORROW' } as UpdateVocabularyDto),
    ).rejects.toThrow(ConflictException);
  });

  it('throws NotFound when another user tries to read, update or delete an entry', async () => {
    const { service } = createService();
    const entry = await service.create(userIdA, createDto);

    await expect(service.getOne(userIdB, entry.id)).rejects.toThrow(NotFoundException);
    await expect(
      service.update(userIdB, entry.id, { translation: 'x' } as UpdateVocabularyDto),
    ).rejects.toThrow(NotFoundException);
    await expect(service.remove(userIdB, entry.id)).rejects.toThrow(NotFoundException);

    // Nothing was deleted or modified.
    expect((await service.getOne(userIdA, entry.id)).id).toBe(entry.id);
  });

  it('deletes only the owned entry', async () => {
    const { service, repo } = createService();
    const entry = await service.create(userIdA, createDto);

    await service.remove(userIdA, entry.id);

    expect(repo.entries).toHaveLength(0);
  });

  it('throws NotFound when deleting a missing entry', async () => {
    const { service } = createService();
    await expect(service.remove(userIdA, 'missing-id')).rejects.toThrow(NotFoundException);
  });
});
