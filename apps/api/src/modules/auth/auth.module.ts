import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule, JwtModuleOptions } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersModule } from '../users/users.module';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { RefreshSession } from './refresh-session.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([RefreshSession]),
    UsersModule,
    JwtModule.registerAsync({
      global: true, // JwtService is used by guards across feature modules
      inject: [ConfigService],
      useFactory: (config: ConfigService): JwtModuleOptions => {
        const ttl = config.get<string>('JWT_ACCESS_TTL') ?? '15m';
        return {
          secret: config.get<string>('JWT_ACCESS_SECRET'),
          // "15m"-style string is valid for jsonwebtoken's expiresIn
          signOptions: { expiresIn: ttl as never },
        };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService],
})
export class AuthModule {}
