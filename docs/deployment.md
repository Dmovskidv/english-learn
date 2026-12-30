# Deployment

Initial providers (spec §13):

| Component | Provider              | Purpose                |
| --------- | --------------------- | ---------------------- |
| Frontend  | Vercel                | React/Vite static app  |
| Backend   | Render (Free Web Service) | NestJS API        |
| Database  | Neon (Free)           | Managed PostgreSQL     |

> This document is finalized in Phase 7. The sections below describe the target setup; concrete configs (`render.yaml`, Dockerfiles, Vercel settings) are added then.

## Backend — Render

- Production Dockerfile or native Node build; bind to `0.0.0.0`; read `PORT` from the environment.
- Migrations run as a controlled release step (not per request).
- Health endpoint: `GET /api/v1/health` (implemented in Phase 0).
- Production env vars configured in the Render dashboard: `DATABASE_URL` (Neon), `JWT_*` secrets, `FRONTEND_ORIGIN` (Vercel URL), `AI_PROVIDER`.

## Frontend — Vercel

- Build: `pnpm --filter @english-learn/web build` with the web app as the root/build directory.
- `VITE_API_URL` set to the deployed API base URL (public variable only).
- SPA route fallback for React Router.

## Database — Neon

- Standard PostgreSQL connection string; SSL as required by Neon.
- Migrations as the schema source of truth; no provider-specific features.
- Backup/export procedure documented in Phase 7.

## Portability requirements (spec §13.5)

- Standard PostgreSQL + standard Docker image for the API.
- Environment-based configuration; no provider-specific SDKs in business modules.
- No persistent local filesystem dependencies.
- Frontend and backend deploy independently; a provider switch must require deployment/config changes only.
