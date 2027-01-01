import { INestApplication, Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Express } from 'express';
import cookieParser from 'cookie-parser';

export function configureApp(app: INestApplication, config: ConfigService): void {
  (app.getHttpAdapter().getInstance() as Express).set('trust proxy', 1);
  app.setGlobalPrefix('api/v1');
  app.use(cookieParser());
  const allowedOrigins = config.get<string[]>('FRONTEND_ORIGIN') ?? [];
  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
  });
  Logger.log(`CORS allowed origins: ${allowedOrigins.join(', ') || '(none)'}`, 'Bootstrap');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
}
