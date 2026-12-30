import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class RegisterDto {
  @ApiProperty({ example: 'user@example.com' })
  @IsEmail({}, { message: 'email must be a valid email address' })
  email!: string;

  @ApiProperty({ minLength: 8, maxLength: 72, example: 'correct-horse-battery' })
  @IsString()
  @MinLength(8, { message: 'password must be at least 8 characters long' })
  @MaxLength(72, { message: 'password must be at most 72 characters long' })
  password!: string;

  @ApiProperty({ minLength: 1, maxLength: 100, example: 'Alice' })
  @IsString()
  @IsNotEmpty({ message: 'displayName must not be empty' })
  @MaxLength(100, { message: 'displayName must be at most 100 characters long' })
  displayName!: string;
}
