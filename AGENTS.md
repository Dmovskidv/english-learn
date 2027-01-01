# AGENTS.md — instructions for AI coding agents

This project is built from `docs/spec.md` (Product & Technical Specification). Read it fully before changing anything. The implementation is phased (spec §15); each phase must end with a runnable application.

## Commands

Run from the repository root:

```sh
pnpm dev               # API (localhost:3000) + web (localhost:5173) in watch mode
pnpm docker:up         # local PostgreSQL (required by the API from Phase 1)
pnpm lint              # ESLint (api) + oxlint (web)
pnpm typecheck         # strict TypeScript check for both apps
pnpm test              # unit tests
pnpm --filter @english-learn/api test:e2e

# TypeORM migrations (api only; each runs `pnpm build` first)
pnpm --filter @english-learn/api migration:run      # apply pending migrations
pnpm --filter @english-learn/api migration:revert   # revert last migration
pnpm --filter @english-learn/api migration:generate # generate migration from entity changes
```

After any change: run `pnpm lint`, `pnpm typecheck`, `pnpm test` (and `pnpm --filter @english-learn/api test:e2e` when touching the API), plus `pnpm build` before reporting a phase complete. Do not claim a check passed unless it was actually executed successfully.

## Conventions

- **TypeScript strict mode** in both apps. No `any`, no `@ts-ignore` without explanation.
- **pnpm workspaces.** Add dependencies per-app with `pnpm --filter @english-learn/<app> add ...`. Do not install new dependencies without a clear reason from the spec.
- **NestJS is pinned to v11** (12 is ESM-only, incompatible with the CJS Jest toolchain). TypeScript is pinned to ~5.9 in `apps/api` for the same reason; `apps/web` stays on TS ~7.1 with `tsc -b` — do not align the versions across apps.
- Thin controllers; business logic lives in services. Validate all external input with class-validator DTOs.
- Enforce authorization in the backend: scope every user-owned record by the authenticated user's ID from the token, never trust a client-supplied `userId`.
- Use TypeORM migrations as the schema source of truth; never enable `synchronize: true`.
- API conventions: base path `/api/v1`, JSON, consistent error shape `{ statusCode, message, error }`, correct status codes, pagination for lists, Swagger documented.

## Security rules (never violate)

- Never store or log plaintext passwords, tokens, secrets, or API keys; never return password hashes.
- Secrets live only in environment variables. Never commit `.env` files; keep `.env.example` files up to date instead.
- Frontend must never contain database credentials, JWT secrets, or AI provider keys; only `VITE_`-prefixed (public) variables are allowed there.
- Guest mode must never become a shared authenticated account and must not weaken authorization on protected endpoints.

## Workflow

- Work phase by phase (spec §15 in `docs/spec.md`); keep changes small and cohesive; run the checks above after each phase.
- Do not implement out-of-scope features (spec §16) without explicit approval.
- Never run `git commit` or `git push` unless the user explicitly asks.
