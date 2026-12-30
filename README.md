# English Vocabulary Trainer

Personal English vocabulary learning application: register, build your vocabulary, practice with flashcards and multiple-choice exercises, and track your progress.

- **Product & technical specification:** [spec.md](./spec.md)
- **Architecture overview:** [docs/architecture.md](./docs/architecture.md)
- **Deployment guide:** [docs/deployment.md](./docs/deployment.md)
- **Instructions for AI coding agents:** [AGENTS.md](./AGENTS.md)

## Stack

| Layer    | Technology                                                                                  |
| -------- | ------------------------------------------------------------------------------------------- |
| Frontend | React 19, TypeScript (strict), Vite, React Router, TanStack Query, Tailwind CSS, i18next     |
| Backend  | NestJS 11, TypeScript (strict), REST API, Swagger, class-validator, JWT (Phase 1)            |
| Database | PostgreSQL 16 (Docker locally, Neon in production), TypeORM migrations (Phase 1)             |
| Tooling  | pnpm workspaces, Docker Compose, ESLint (API) / oxlint (web)                                 |

> The backend is pinned to NestJS 11: NestJS 12 is ESM-only and is not compatible with the CJS Jest/ts-jest test toolchain. Revisit when the test tooling supports it.

## Monorepo layout

```text
english-learn/
  apps/
    web/    React + Vite frontend
    api/    NestJS REST API
  docs/     architecture, deployment
  docker-compose.yml
  spec.md
```

## Quick start

Prerequisites: Node.js >= 20, pnpm >= 11, Docker Desktop.

1. **Install dependencies**

   ```sh
   pnpm install
   ```

2. **Create environment files** (from the examples; local `.env` files are gitignored)

   ```sh
   Copy-Item .env.example .env          # root — Docker Compose / PostgreSQL
   Copy-Item apps\api\.env.example apps\api\.env
   Copy-Item apps\web\.env.example apps\web\.env
   ```

3. **Start PostgreSQL**

   ```sh
   pnpm docker:up        # runs: docker compose up -d
   pnpm docker:logs      # optional: follow logs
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

Available in the workspace root (run for all projects) and in each app:

| Script                    | Purpose                                        |
| ------------------------- | ---------------------------------------------- |
| `pnpm dev`                | Run API + web in watch mode                    |
| `pnpm build`              | Production builds                              |
| `pnpm lint`               | ESLint (api) / oxlint (web)                    |
| `pnpm typecheck`          | TypeScript strict type checking                |
| `pnpm test`               | Unit tests                                     |
| `pnpm docker:up/down/logs`| Manage the local PostgreSQL container          |
| `pnpm db:migrate`         | Run TypeORM migrations (api)                   |

API-only: `pnpm --filter @english-learn/api test:e2e`; migrations: `migration:run`, `migration:revert`, `migration:generate` (see `apps/api/package.json`).

## Implementation phases

Track progress against [spec.md §15](./spec.md):

- [x] **Phase 0** — Monorepo foundation, Docker Compose PostgreSQL, config validation, health endpoint, Swagger
- [x] **Phase 1** — Database schema and authentication (register/login/refresh/logout, JWT)
- [x] **Phase 2** — App shell, EN/RU localization, Guest demo mode
- [x] **Phase 3** — Vocabulary CRUD, search, filters, duplicate detection
- [x] **Phase 4** — Study sessions (flashcards both directions, multiple choice), status transitions
- [x] **Phase 5** — Dashboard and statistics
- [x] **Phase 6** — AI vocabulary generator (mock provider)
- [ ] **Phase 7** — Deployment configuration (Render, Vercel, Neon)
