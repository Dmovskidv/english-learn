import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiBearerAuth, ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { parseDurationToMs } from '../../common/parse-duration';
import { toUserProfile, UserProfile } from '../users/user-profile';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';
import { CurrentUser } from './decorators/current-user.decorator';
import { AuthResponseDto, UserProfileDto } from './dto/auth-response.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { JwtAuthGuard, AuthUser } from './guards/jwt-auth.guard';
import { CsrfOriginGuard } from './guards/csrf-origin.guard';

const REFRESH_COOKIE = 'refresh_token';
const AUTH_THROTTLE = { default: { limit: 20, ttl: 60_000 } } as const;

@ApiTags('Auth')
@Controller('auth')
@Throttle(AUTH_THROTTLE)
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
    private readonly config: ConfigService,
  ) {}

  // In production the API and the frontend live on different sites
  // (Render + Vercel), so the cross-site refresh cookie must use
  // SameSite=None together with Secure. Locally (same site) lax is safer.
  private cookieOptions(): {
    httpOnly: true;
    secure: boolean;
    sameSite: 'lax' | 'none';
    path: string;
    maxAge?: number;
  } {
    const production = this.config.get('NODE_ENV') === 'production';
    return {
      httpOnly: true,
      secure: production,
      sameSite: production ? 'none' : 'lax',
      path: '/api/v1/auth',
    };
  }

  private toResponseDto(user: UserProfile, accessToken: string): AuthResponseDto {
    return {
      user: { ...user } as UserProfileDto,
      accessToken,
    };
  }

  @Post('register')
  async register(
    @Body() dto: RegisterDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponseDto> {
    const { user, accessToken, refreshToken } = await this.authService.register(dto);
    res.cookie(REFRESH_COOKIE, refreshToken, {
      ...this.cookieOptions(),
      maxAge: this.refreshCookieMaxAge(),
    });
    return this.toResponseDto(user, accessToken);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponseDto> {
    const { user, accessToken, refreshToken } = await this.authService.login(dto);
    res.cookie(REFRESH_COOKIE, refreshToken, {
      ...this.cookieOptions(),
      maxAge: this.refreshCookieMaxAge(),
    });
    return this.toResponseDto(user, accessToken);
  }

  /** Rotates the refresh session and returns a new access token. */
  @ApiCookieAuth(REFRESH_COOKIE)
  @UseGuards(CsrfOriginGuard)
  @HttpCode(HttpStatus.OK)
  @Post('refresh')
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<AuthResponseDto> {
    const { user, accessToken, refreshToken } = await this.authService.refresh(
      req.cookies?.[REFRESH_COOKIE],
    );
    res.cookie(REFRESH_COOKIE, refreshToken, {
      ...this.cookieOptions(),
      maxAge: this.refreshCookieMaxAge(),
    });
    return this.toResponseDto(user, accessToken);
  }

  /** Revokes the current refresh session and clears the cookie. */
  @UseGuards(CsrfOriginGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @Post('logout')
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<void> {
    await this.authService.logout(req.cookies?.[REFRESH_COOKIE]);
    res.clearCookie(REFRESH_COOKIE, this.cookieOptions());
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('me')
  async me(@CurrentUser() authUser: AuthUser): Promise<UserProfileDto> {
    const user = await this.usersService.findById(authUser.id);
    if (!user) {
      // Valid token, but the account no longer exists.
      throw new UnauthorizedException('User no longer exists');
    }
    return toUserProfile(user);
  }

  private refreshCookieMaxAge(): number {
    return parseDurationToMs(this.config.get<string>('JWT_REFRESH_TTL') ?? '30d');
  }
}
