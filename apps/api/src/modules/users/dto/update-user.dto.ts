import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

export class UpdateUserDto {
  @ApiProperty({ enum: ['en', 'ru'], example: 'en' })
  @IsIn(['en', 'ru'], { message: 'language must be either "en" or "ru"' })
  language!: string;
}
