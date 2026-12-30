import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

export class UpdateUserDto {
  @ApiProperty({ enum: ['en', 'ru'], example: 'en' })
  @IsIn(['en', 'ru'], { message: 'preferredLanguage must be either "en" or "ru"' })
  preferredLanguage!: string;
}
