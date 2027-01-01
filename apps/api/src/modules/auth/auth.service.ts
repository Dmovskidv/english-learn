import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes } from 'node:crypto';
import { IsNull, LessThan, Repository } from 'typeorm';
import { parseDurationToMs } from '../../common/parse-duration';
import { sha256 } from '../../common/crypto.util';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { hashPassword, verifyPassword } from './password.util';
import { RefreshSession } from './refresh-session.entity';
import { toUserProfile, UserProfile } from '../users/user-profile';
import { User } from '../users/user.entity';
import { UsersService } from '../users/users.service';

export interface AuthSession {
  user: UserProfile;
  accessToken: string;
  /** Opaque refresh token; delivered as an HttpOnly cookie, never stored raw. */
  refreshToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwt: JwtService,
    @InjectRepository(RefreshSession)
    private readonly refreshSessions: Repository<RefreshSession>,
    private readonly config: ConfigService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthSession> {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.usersService.findByEmail(email);
    if (existing) {
      throw new ConflictException('Email is already registered');
    }
    const user = await this.usersService.createUser({
      email,
      password: await hashPassword(dto.password),
      name: dto.name,
    });
    return this.issueTokens(user);
  }

  async login(dto: LoginDto): Promise<AuthSession> {
    const email = dto.email.trim().toLowerCase();
    const user = await this.usersService.findByEmail(email);
    if (!user || !(await verifyPassword(dto.password, user.password))) {
      // Same message for unknown email and wrong password (no account enumeration).
      throw new UnauthorizedException('Invalid email or password');
    }
    return this.issueTokens(user);
  }

  /**
   * Rotates the refresh session. Reuse of an already-revoked token revokes
   * every session of that user (token-theft response).
   */
  async refresh(refreshToken: string | undefined): Promise<AuthSession> {
    if (!refreshToken) {
      throw new UnauthorizedException('Missing refresh token');
    }
    const session = await this.refreshSessions.findOne({
      where: { tokenHash: sha256(refreshToken) },
      relations: { user: true },
    });
    if (!session) {
      throw new UnauthorizedException('Invalid refresh token');
    }
    if (session.revokedAt) {
      await this.revokeAllSessions(session.userId);
      throw new UnauthorizedException('Refresh token has been revoked');
    }
    if (session.expiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException('Refresh token has expired');
    }

    // Rotate atomically: a concurrent request with the same token must lose
    // this race and be treated as reuse (token-theft response).
    const rotated = await this.refreshSessions.update(
      { id: session.id, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
    if (!rotated.affected) {
      await this.revokeAllSessions(session.userId);
      throw new UnauthorizedException('Refresh token has been revoked');
    }
    return this.issueTokens(session.user);
  }

  async logout(refreshToken: string | undefined): Promise<void> {
    if (!refreshToken) {
      return;
    }
    await this.refreshSessions.update(
      { tokenHash: sha256(refreshToken), revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
  }

  private async issueTokens(user: User): Promise<AuthSession> {
    // Lazy cleanup: drop this user's expired sessions so the table doesn't grow unbounded.
    await this.refreshSessions.delete({ userId: user.id, expiresAt: LessThan(new Date()) });

    const accessToken = await this.jwt.signAsync({ sub: user.id, email: user.email });
    const refreshToken = randomBytes(48).toString('base64url');
    const ttlMs = parseDurationToMs(this.config.get<string>('JWT_REFRESH_TTL') ?? '30d');
    await this.refreshSessions.insert({
      userId: user.id,
      tokenHash: sha256(refreshToken),
      expiresAt: new Date(Date.now() + ttlMs),
    });
    return { user: toUserProfile(user), accessToken, refreshToken };
  }

  private revokeAllSessions(userId: string): Promise<unknown> {
    return this.refreshSessions.update(
      { userId, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
  }
}
