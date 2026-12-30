import 'dotenv/config';
import { createDataSource } from './data-source.factory';

// Standalone DataSource used by the TypeORM CLI for migration commands.
// Paths are resolved from the compiled output (dist) after `pnpm build`.
export default createDataSource(process.env.DATABASE_URL, {
  entities: ['dist/modules/**/*.entity.js'],
  migrations: ['dist/database/migrations/*.js'],
});
