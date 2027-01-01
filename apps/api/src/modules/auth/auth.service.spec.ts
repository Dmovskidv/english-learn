import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { FindOperator, Repository } from 'typeorm';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshSession } from './refresh-session.entity';
import { UsersService } from '../users/users.service';
import { User } from '../users/user.entity';

/** Minimal in-memory repository stub for refresh sessions. */
function createRefreshRepoMock() {
  const sessions: Array<Record<string, unknown>> = [];
  return {
    sessions,
    findOne: jest.fn(({ where }: { where: { tokenHash: string } }) => {
      const found = sessions.find((s) => s.tokenHash === where.tokenHash);
      // Mimic TypeORM relations: { user: true } attaches the user to the result.
      return Promise.resolve(found ? { ...found, user: createUser() } : null);
    }),
    insert: jest.fn((entity: Record<string, unknown>) => {
      sessions.push({ id: `session-${sessions.length + 1}`, revokedAt: null, ...entity });
      return Promise.resolve();
    }),
    update: jest.fn((criteria: Record<string, unknown>, patch: Record<string, unknown>) => {
      let affected = 0;
      for (const session of sessions) {
        if (criteria.id !== undefined && session.id !== criteria.id) continue;
        if (criteria.tokenHash !== undefined && session.tokenHash !== criteria.tokenHash) continue;
        if (criteria.userId !== undefined && session.userId !== criteria.userId) continue;
        // criteria.revokedAt is IsNull(): only still-active sessions match.
        if ('revokedAt' in criteria && session.revokedAt !== null) continue;
        Object.assign(session, patch);
        affected++;
      }
      return Promise.resolve({ affected });
    }),
    delete: jest.fn((criteria: Record<string, unknown>) => {
      // criteria.expiresAt is LessThan(new Date()): delete only expired sessions.
      const expiresAt = criteria.expiresAt as FindOperator<Date> | undefined;
      const cutoff = expiresAt ? new Date(expiresAt.value).getTime() : undefined;
      for (let i = sessions.length - 1; i >= 0; i--) {
        const session = sessions[i];
        if (criteria.userId !== undefined && session.userId !== criteria.userId) continue;
        if (
          cutoff &&
          session.expiresAt instanceof Date &&
          session.expiresAt.getTime() >= cutoff
        ) {
          continue;
        }
        sessions.splice(i, 1);
      }
      return Promise.resolve();
    }),
  };
}

function createUser(overrides: Partial<User> = {}): User {
  return {
    id: 'user-1',
    email: 'alice@example.com',
    password: '$argon2id$hash',
    name: 'Alice',
    language: 'en',
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as User;
}

/** Minimal structural shape of UsersService used in tests. */
type UsersServiceLike = Pick<UsersService, 'findByEmail' | 'createUser' | 'findById'>;

function createAuthService(options: {
  users?: UsersServiceLike;
  refreshRepo?: ReturnType<typeof createRefreshRepoMock>;
  findByEmailResult?: User | null;
  verifyResult?: boolean;
}) {
  const refreshRepo = options.refreshRepo ?? createRefreshRepoMock();
  const usersService = options.users ?? {
    findByEmail: jest.fn().mockResolvedValue(options.findByEmailResult ?? null),
    createUser: jest.fn(async (input: { email: string; password: string; name: string }) =>
      createUser({ email: input.email, password: input.password, name: input.name }),
    ),
    findById: jest.fn(),
  };
  const jwt = {
    signAsync: jest.fn().mockResolvedValue('jwt-token'),
    verifyAsync: jest.fn(),
  } as unknown as JwtService;

  const service = new AuthService(
    usersService as unknown as UsersService,
    jwt,
    refreshRepo as unknown as Repository<RefreshSession>,
    new ConfigService(),
  );
  return { service, refreshRepo, usersService };
}

const registerDto: RegisterDto = {
  email: 'Alice@Example.com ',
  password: 'correct-horse-battery',
  name: '  Alice  ',
} as RegisterDto;

const loginDto: LoginDto = { email: 'Alice@Example.com', password: 'pw' } as LoginDto;

describe('AuthService', () => {
  describe('register', () => {
    it('creates the user, normalizes email, and issues tokens', async () => {
      const { service, usersService, refreshRepo } = createAuthService({});

      const result = await service.register(registerDto);

      expect(usersService.createUser).toHaveBeenCalledWith(
        expect.objectContaining({ email: 'alice@example.com', name: '  Alice  ' }),
      );
      expect(result.accessToken).toBe('jwt-token');
      expect(result.refreshToken).toEqual(expect.any(String));
      expect(refreshRepo.sessions).toHaveLength(1);
      expect(refreshRepo.sessions[0]).toMatchObject({ userId: 'user-1' });
      // only the hash is persisted
      expect(JSON.stringify(refreshRepo.sessions[0])).not.toContain(result.refreshToken);
    });

    it('throws ConflictException when the email is already registered', async () => {
      const { service } = createAuthService({ findByEmailResult: createUser() });

      await expect(service.register(registerDto)).rejects.toThrow(ConflictException);
    });
  });

  describe('login', () => {
    it('throws UnauthorizedException when the user does not exist', async () => {
      const { service } = createAuthService({ findByEmailResult: null });
      await expect(service.login(loginDto)).rejects.toThrow(UnauthorizedException);
    });

    it('throws UnauthorizedException when verification fails', async () => {
      // Malformed hash in storage → verification returns false → 401.
      const user = createUser();
      const usersService = {
        findByEmail: jest.fn().mockResolvedValue(user),
        createUser: jest.fn(),
        findById: jest.fn(),
      };
      const { service } = createAuthService({ users: usersService });

      await expect(service.login(loginDto)).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('refresh', () => {
    it('throws when the token is missing', async () => {
      const { service } = createAuthService({});
      await expect(service.refresh(undefined)).rejects.toThrow('Missing refresh token');
    });

    it('throws when the token is unknown', async () => {
      const { service } = createAuthService({});
      await expect(service.refresh('unknown-token')).rejects.toThrow('Invalid refresh token');
    });

    it('rotates: revokes the old session and inserts a new one', async () => {
      const { service, refreshRepo } = createAuthService({});
      const registered = await service.register(registerDto);
      const oldToken = registered.refreshToken;

      const result = await service.refresh(oldToken);

      expect(result.refreshToken).not.toBe(oldToken);
      expect(refreshRepo.sessions).toHaveLength(2);
      expect(refreshRepo.sessions[0].revokedAt).toBeInstanceOf(Date);
      expect(refreshRepo.sessions[1].revokedAt).toBeNull();
    });

    it('revokes ALL user sessions when a revoked token is reused', async () => {
      const { service, refreshRepo } = createAuthService({});
      const registered = await service.register(registerDto);
      const oldToken = registered.refreshToken;
      const rotated = await service.refresh(oldToken);

      // Reuse of the already-rotated token
      await expect(service.refresh(oldToken)).rejects.toThrow('revoked');

      // The rotation from the reuse attack must have revoked the new session too
      const revoked = refreshRepo.sessions.filter((s) => s.revokedAt instanceof Date);
      expect(revoked).toHaveLength(2);
      expect(refreshRepo.sessions.find((s) => s.tokenHash === rotated.refreshToken)).toBeUndefined();
    });
  });

  describe('logout', () => {
    it('revokes the session for the provided token', async () => {
      const { service, refreshRepo } = createAuthService({});
      const registered = await service.register(registerDto);

      await service.logout(registered.refreshToken);

      expect(refreshRepo.sessions[0].revokedAt).toBeInstanceOf(Date);
    });

    it('does nothing without a token', async () => {
      const { service, refreshRepo } = createAuthService({});
      await service.logout(undefined);
      expect(refreshRepo.update).not.toHaveBeenCalled();
    });
  });
});
