# Architecture

## Overview

Modular monolith: independently deployable React frontend and NestJS API, one PostgreSQL database.

```text
Browser
  |
  v
React + Vite frontend  (apps/web)
  |
  | HTTPS / JSON REST API, base path /api/v1
  v
NestJS backend  (apps/api)
  +-- Auth module        (Phase 1)
  +-- Users module       (Phase 1)
  +-- Vocabulary module  (Phase 3)
  +-- Learning module    (Phase 4)
  +-- Dashboard module   (Phase 5)
  +-- AI module          (Phase 6)
  +-- Health module      (Phase 0, live)
  |
  v
PostgreSQL (Docker locally, Neon in production)
```

The frontend never connects to PostgreSQL directly and never receives secrets. Provider choices (hosting, DB, AI) must not leak into business logic — see spec §5 and §13.5.

## Backend structure

```text
apps/api/src/
  main.ts                 bootstrap: global prefix api/v1, CORS, ValidationPipe, Swagger (/api/docs)
  app.module.ts           ConfigModule (env validation at startup) + feature modules
  config/                 typed app configuration, Joi env validation schema
  modules/<feature>/      feature-oriented modules: controller + module (+ service, entity, DTOs)
```

- Controllers stay thin; business logic lives in services.
- All write endpoints use DTO validation (`class-validator` + global `ValidationPipe`).
- Environment variables are validated at startup (`config/env.validation.ts`); variables for not-yet-implemented features are optional until their phase ships.

## Authentication strategy (Phase 1)

Bearer + refresh-token hybrid, documented here per spec §6.1:

- `POST /api/v1/auth/login` returns a short-lived access JWT (default 15 min). The frontend keeps it in memory only — never in `localStorage`.
- A refresh token is issued as an `HttpOnly`, `Secure` (production), `SameSite=Lax` cookie. Only the refresh token **hash** is stored server-side; rotation on every refresh; logout revokes the session.
- `POST /api/v1/auth/refresh` exchanges a valid refresh cookie for a new token pair; the frontend transparently retries after a 401. Reuse of a rotated refresh token revokes **all** sessions of that user (token-theft response).
- Passwords hashed with Argon2id. CORS restricted to the configured `FRONTEND_ORIGIN`.

## Data model (from spec §8)

| Entity            | Owner scoping                        | Notes                                                        |
| ----------------- | ------------------------------------ | ------------------------------------------------------------ |
| `User`            | —                                    | `password` (Argon2id hash) never leaves the server           |
| `RefreshSession`  | `userId` FK (CASCADE)                | Phase 1: only SHA-256 hash of the opaque refresh token; rotation + reuse detection |
| `Vocabulary`      | `userId` FK                          | unique `(userId, normalizedWord)`; indexes for list queries  |
| `LearningSession` | `userId` FK (CASCADE)               | mode, counters, started/completed timestamps (Phase 4)       |
| `LearningAnswer`  | `userId` FK, `sessionId`, `vocabularyId` | `answerType` (SELF_ASSESSMENT / MULTIPLE_CHOICE), result; one answer per word per session; `vocabularyId` is `ON DELETE SET NULL` so answer history survives vocabulary deletion |

Deletion behavior for historical answers is decided in Phase 4 (snapshot vs. nullable reference) and documented there.

## Frontend structure

```text
apps/web/src/
  app/        providers (TanStack Query), App shell
  routes/     route definitions (React Router)
  pages/      route-level pages
  features/   feature folders (auth, vocabulary, study, ai-generator, ...) — added per phase
  components/ shared presentational components
  lib/        API client, i18n init
  locales/    en.json / ru.json translation resources
  styles/     Tailwind entry
```

Server state via TanStack Query; every data-driven page handles loading, empty, error, and success states (spec §7.3).

## AI generator (Phase 6)

Provider abstraction `AIProvider` with two implementations:

- `MockAIProvider` — deterministic, curated sample data (26 entries across all preset topics, words and phrases). Same input always yields the same output; enrichment fills missing fields from the pool or a deterministic template. No API key required.
- `OpenAIProvider` — stub that fails with a clear message; the real integration ships behind the same interface when enabled.

Provider selection lives in `createAiProvider(config)`: `AI_PROVIDER=mock` (default) or `openai` — the latter **fails at startup** if `OPENAI_API_KEY` is missing (spec §6.7). The API key exists only in backend env variables.

Endpoints: `POST /api/v1/ai/vocabulary/generate` and `POST /api/v1/ai/vocabulary/enrich` (JWT-protected, DTO-validated). Generation **never persists anything** — the client selects/edits entries and saves them through the regular vocabulary endpoints, so per-user ownership and duplicate handling (409) apply unchanged.

## Guest mode (Phase 2)

Purely client-side demo: a curated static vocabulary and sample statistics rendered in the UI. Guests make no authenticated API calls, cannot mutate registered users' data, and see a persistent "Guest Demo" indicator with a sign-up path.
