// Central, typed application configuration loaded from environment variables.

import { parseAllowedOrigins } from '../common/parse-allowed-origins';

export const appConfigLoader = () => ({
  NODE_ENV: process.env.NODE_ENV ?? 'development',
  PORT: parseInt(process.env.PORT ?? '3000', 10),
  DATABASE_URL: process.env.DATABASE_URL ?? '',
  FRONTEND_ORIGIN: parseAllowedOrigins(process.env.FRONTEND_ORIGIN ?? ''),
  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET ?? '',
  JWT_ACCESS_TTL: process.env.JWT_ACCESS_TTL ?? '15m',
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET ?? '',
  JWT_REFRESH_TTL: process.env.JWT_REFRESH_TTL ?? '30d',
  AI_PROVIDER: process.env.AI_PROVIDER ?? 'mock',
  OPENAI_API_KEY: process.env.OPENAI_API_KEY ?? '',
  OPENAI_MODEL: process.env.OPENAI_MODEL ?? '',
});
