import { UsersService } from './users.service';
import { User } from './user.entity';

function createRepoMock() {
  return {
    findOne: jest.fn(),
    create: jest.fn((input: Partial<User>) => ({ id: 'new-id', ...input }) as User),
    save: jest.fn(async (user: User) => user),
    preload: jest.fn(),
  };
}

describe('UsersService', () => {
  it('normalizes email to lowercase + trim when looking up by email', async () => {
    const repo = createRepoMock();
    repo.findOne.mockResolvedValue(null);
    const service = new UsersService(repo as never);

    await service.findByEmail('  Alice@Example.COM  ');

    expect(repo.findOne).toHaveBeenCalledWith({ where: { email: 'alice@example.com' } });
  });

  it('normalizes email when creating a user', async () => {
    const repo = createRepoMock();
    const service = new UsersService(repo as never);

    await service.createUser({
      email: '  Bob@Example.COM  ',
      password: 'hash',
      name: '  Bob ',
    });

    expect(repo.create).toHaveBeenCalledWith({
      email: 'bob@example.com',
      password: 'hash',
      name: 'Bob',
    });
    expect(repo.save).toHaveBeenCalled();
  });

  it('looks up by id', async () => {
    const repo = createRepoMock();
    const service = new UsersService(repo as never);

    await service.findById('user-1');

    expect(repo.findOne).toHaveBeenCalledWith({ where: { id: 'user-1' } });
  });

  it('updates preferred language via preload+save', async () => {
    const repo = createRepoMock();
    repo.preload = jest.fn(async (input: Partial<User>) => ({
      id: input.id,
      email: 'a@b.c',
      password: 'hash',
      name: 'A',
      createdAt: new Date(),
      updatedAt: new Date(),
      ...input,
    }) as User);
    const service = new UsersService(repo as never);

    const result = await service.updateLanguage('user-1', 'ru');

    expect(repo.preload).toHaveBeenCalledWith({ id: 'user-1', language: 'ru' });
    expect(result?.language).toBe('ru');
  });

  it('returns null when the user does not exist', async () => {
    const repo = createRepoMock();
    repo.preload = jest.fn().mockResolvedValue(null);
    const service = new UsersService(repo as never);

    await expect(service.updateLanguage('missing', 'ru')).resolves.toBeNull();
  });
});
