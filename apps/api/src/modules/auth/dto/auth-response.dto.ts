import { ApiProperty } from '@nestjs/swagger';
import { UserProfile } from '../../users/user-profile';

export class UserProfileDto implements UserProfile {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  language!: string;
}

export class AuthResponseDto {
  @ApiProperty({ type: UserProfileDto })
  user!: UserProfileDto;

  @ApiProperty({ description: 'Short-lived JWT access token (Bearer)' })
  accessToken!: string;
}
