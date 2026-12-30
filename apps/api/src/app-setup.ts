import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Express } from 'express';
import cookieParser from 'cookie-parser';

/**
 * Shared bootstrap configuration so the production server (main.ts) and
 * the e2e tests behave identically.
 */
export function configureApp(app: INestApplication, config: ConfigService): void {
  // Behind Render's reverse proxy: derive the real client IP so the
  // throttler rate-limits per user, not for the whole proxy.
  (app.getHttpAdapter().getInstance() as Express).set('trust proxy', 1);
  app.setGlobalPrefix('api/v1');
  app.use(cookieParser());
  app.enableCors({
    origin: config.get<string>('FRONTEND_ORIGIN'),
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
}
