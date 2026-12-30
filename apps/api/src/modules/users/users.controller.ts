import { Body, Controller, Patch, UnauthorizedException, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard, AuthUser } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserProfileDto } from '../auth/dto/auth-response.dto';
import { toUserProfile } from './user-profile';
import { UpdateUserDto } from './dto/update-user.dto';
import { UsersService } from './users.service';

/**
 * Profile endpoints for the authenticated user. Ownership is taken from the
 * JWT, never from the client (spec §3.1).
 */
@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Patch('me')
  async updateMe(
    @CurrentUser() authUser: AuthUser,
    @Body() dto: UpdateUserDto,
  ): Promise<UserProfileDto> {
    const user = await this.usersService.updatePreferredLanguage(
      authUser.id,
      dto.preferredLanguage,
    );
    if (!user) {
      throw new UnauthorizedException('User no longer exists');
    }
    return toUserProfile(user);
  }
}
