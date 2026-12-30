import { DataSource, DataSourceOptions } from 'typeorm';

/**
 * Builds TypeORM options shared by the NestJS runtime connection and the
 * TypeORM CLI (migrations). SSL is enabled automatically when the connection
 * URL requests it (e.g. Neon uses sslmode=require).
 */
export function createDataSourceOptions(
  databaseUrl: string | undefined,
  extras: Record<string, unknown> = {},
): DataSourceOptions {
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is not set');
  }
  const options = {
    type: 'postgres',
    url: databaseUrl,
    synchronize: false, // migrations are the single source of truth
    ssl: /sslmode=require/.test(databaseUrl) ? { rejectUnauthorized: false } : undefined,
    ...extras,
  };
  return options as DataSourceOptions;
}

export function createDataSource(
  databaseUrl: string | undefined,
  extras: Record<string, unknown> = {},
): DataSource {
  return new DataSource(createDataSourceOptions(databaseUrl, extras));
}
