# English Vocabulary Trainer

Personal English vocabulary learning application: register, build your vocabulary, practice with flashcards and multiple-choice exercises, and track your progress.

- **Product & technical specification:** [docs/spec.md](./docs/spec.md)
- **Architecture overview:** [docs/architecture.md](./docs/architecture.md)
- **Deployment guide:** [docs/deployment.md](./docs/deployment.md)
- **Instructions for AI coding agents:** [AGENTS.md](./AGENTS.md)

## Stack

| Layer    | Technology                                                                              |
| -------- | --------------------------------------------------------------------------------------- |
| Frontend | React 19, TypeScript (strict), Vite, React Router, TanStack Query, Tailwind CSS, i18next |
| Backend  | NestJS 11, REST API, Swagger, class-validator, JWT                                      |
| Database | PostgreSQL 16 (Docker locally, Neon in production), TypeORM migrations                   |
| Tooling  | pnpm workspaces, Docker Compose, ESLint (API) / oxlint (web)                             |

> The backend is pinned to NestJS 11: NestJS 12 is ESM-only and is not compatible with the CJS Jest/ts-jest test toolchain. Revisit when the test tooling supports it.

## Quick start

Prerequisites: Node.js >= 20, pnpm >= 11, Docker Desktop.

1. **Install dependencies**

   ```sh
   pnpm install
   ```

2. **Create environment files** (local `.env` files are gitignored)

   ```sh
   cp .env.example .env
   cp apps/api/.env.example apps/api/.env
   cp apps/web/.env.example apps/web/.env
   ```

3. **Start PostgreSQL**

   ```sh
   pnpm docker:up
   ```

   The database listens on `localhost:5432` (`postgres/postgres`, database `vocabulary`).

4. **Run the apps**

   ```sh
   pnpm dev              # API on http://localhost:3000, web on http://localhost:5173
   ```

   - API health check: <http://localhost:3000/api/v1/health>
   - Swagger docs: <http://localhost:3000/api/docs>
   - Web app: <http://localhost:5173>

## Scripts

From the workspace root (runs in all projects):

| Script                     | Purpose                     |
| -------------------------- | --------------------------- |
| `pnpm dev`                 | API + web in watch mode     |
| `pnpm build`               | Production builds           |
| `pnpm lint`                | ESLint (api) / oxlint (web) |
| `pnpm typecheck`           | TypeScript strict checking  |
| `pnpm test`                | Unit tests (jest / vitest)  |
| `pnpm docker:up/down/logs` | Local PostgreSQL container  |

API only (`pnpm --filter @english-learn/api <script>`):

| Script               | Purpose                          |
| -------------------- | -------------------------------- |
| `test:e2e`           | End-to-end tests                 |
| `migration:run`      | Apply pending migrations         |
| `migration:revert`   | Revert the last migration        |
| `migration:generate` | Generate migration from entities |

Implementation progress is tracked against [docs/spec.md §15](./docs/spec.md).
