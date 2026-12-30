# Personal English Vocabulary Trainer
## Product & Technical Specification for AI Coding Agents

**Document version:** 1.0  
**Status:** MVP specification  
**Product type:** Responsive web application  
**Primary language:** English (application supports English and Russian)

---

## 1. Purpose

Build a personal English vocabulary learning application that allows users to:

- Register and sign in.
- Add, edit, search, filter, and delete English words and phrases.
- Practice vocabulary using interactive flashcards and multiple-choice exercises.
- Track basic learning progress.
- Explore the application as a guest without creating an account.
- Prepare vocabulary using an AI-powered generator.

The MVP must be useful without an OpenAI API key. AI functionality must therefore support a mock/demo provider and be designed so that a real provider can be enabled later through backend configuration.

The architecture must support multiple registered users from the beginning. Each user's vocabulary and learning history must remain private and isolated.

## 2. Product principles

1. **Vocabulary-first:** keep the MVP focused on learning words and phrases.
2. **Simple UX:** make adding a word and starting a study session quick.
3. **User ownership:** all persistent user data belongs to an authenticated user.
4. **Guest preview:** visitors can explore a safe demo environment without registration.
5. **AI is optional:** core functionality must not depend on an external AI service.
6. **Provider independence:** hosting, database, and AI provider choices must not leak into business logic.
7. **Extensible modular monolith:** avoid microservices and unnecessary abstractions in the MVP.
8. **Data portability:** use standard PostgreSQL and migrations; do not rely on provider-specific database features.

## 3. User types and access rules

### 3.1 Registered user

An authenticated user can:

- Manage their own vocabulary.
- Create, edit, view, search, filter, and delete vocabulary entries.
- Start study sessions.
- Submit answers and see session results.
- View their own dashboard and learning statistics.
- Use the AI generator interface.
- Change interface language and profile settings.

All user-owned records must be scoped by the authenticated user's ID on the backend. Never trust a `userId` supplied by the frontend for authorization.

### 3.2 Guest

A visitor can enter the application using a **Continue as Guest** action.

Guest capabilities:

- Explore the dashboard and main navigation.
- View a predefined sample vocabulary set.
- Try flashcards in both directions.
- Try multiple-choice exercises.
- See example statistics and the AI generator experience.

Guest restrictions:

- Cannot read or modify registered users' data.
- Cannot create persistent account-owned records.
- Cannot invoke a real paid AI API.
- Must not be treated as an authenticated user.

Guest data strategy for MVP:

- Store a small, curated demo dataset in the application (seeded/static data or a dedicated read-only demo service).
- Keep guest study interactions client-side or ephemeral.
- Do not create a shared demo account whose credentials or data can be modified by visitors.
- Clearly indicate that the user is in Guest/Demo mode.
- Provide a visible path to registration/sign-in.

The guest implementation must not weaken authentication or authorization for protected API endpoints.

### 3.3 Future multi-user support

Multi-user support is part of the initial data model, not a later migration. All persistent vocabulary and learning records must have an owner reference.

---

## 4. Technology stack

Use the following stack unless a concrete compatibility issue requires a documented alternative.

### Frontend

- React
- TypeScript with strict mode
- Vite
- React Router
- TanStack Query for server state
- Zustand only if shared client state is genuinely needed
- Tailwind CSS
- shadcn/ui
- React Hook Form
- Zod
- i18next / react-i18next

### Backend

- NestJS
- TypeScript with strict mode
- REST API
- TypeORM
- PostgreSQL
- JWT-based authentication
- Passport (if useful for the selected NestJS authentication strategy)
- Argon2id or bcrypt for password hashing
- Swagger / OpenAPI
- DTO validation using class-validator and class-transformer

### Tooling and infrastructure

- pnpm workspaces (recommended) or another single documented package manager.
- Docker and Docker Compose for local development.
- GitHub for source control.
- Render for the initial backend deployment.
- Vercel for the initial frontend deployment.
- Neon for managed PostgreSQL.
- GitHub Actions may be used for CI checks.

Do not add Redis, queues, microservices, Kubernetes, or a complex state-management framework to the MVP unless a demonstrated requirement appears.

---

## 5. High-level architecture

Use a **modular monolith** with independently deployable frontend and backend applications.

```text
Browser
  |
  v
React + Vite frontend
  |
  | HTTPS / JSON REST API
  v
NestJS backend
  |
  +-- Auth module
  +-- Users module
  +-- Vocabulary module
  +-- Learning module
  +-- Dashboard module
  +-- AI module
  +-- Health module
  |
  v
PostgreSQL (Neon)
```

The frontend must not connect directly to PostgreSQL or contain database credentials, JWT signing secrets, or AI provider keys.

### 5.1 Suggested repository layout

A monorepo is recommended for the MVP:

```text
english-vocabulary-trainer/
  apps/
    web/
      src/
        app/
        components/
        features/
          auth/
          dashboard/
          vocabulary/
          study/
          ai-generator/
          statistics/
          settings/
        hooks/
        lib/
        locales/
        routes/
        styles/
      public/
      Dockerfile
      package.json

    api/
      src/
        main.ts
        app.module.ts
        common/
        config/
        database/
        modules/
          auth/
          users/
          vocabulary/
          learning/
          dashboard/
          ai/
          health/
      test/
      Dockerfile
      package.json

  docs/
    architecture.md
    deployment.md

  .github/
    workflows/

  docker-compose.yml
  package.json
  pnpm-workspace.yaml
  .env.example
  .gitignore
  README.md
  AGENTS.md
```

Keep modules feature-oriented. Avoid creating generic abstractions before they are needed.

---

## 6. Functional requirements

### 6.1 Authentication

Implement:

- User registration.
- User login.
- User logout.
- Current-user endpoint.
- Protected routes and API endpoints.
- Secure password hashing.
- Duplicate email validation.
- Consistent API error responses.

Suggested API:

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/v1/auth/register` | Register a user |
| POST | `/api/v1/auth/login` | Sign in |
| POST | `/api/v1/auth/logout` | Sign out / invalidate refresh session if implemented |
| GET | `/api/v1/auth/me` | Get current user |

Authentication implementation requirements:

- Never store plaintext passwords.
- Never expose password hashes in API responses.
- Configure appropriate token expiry.
- Prefer short-lived access tokens and a secure refresh-token strategy if refresh tokens are implemented.
- If refresh tokens are stored, store only their hashes server-side.
- Use `HttpOnly`, `Secure` (in production), and appropriate `SameSite` cookie settings if using cookies.
- Protect state-changing cookie-authenticated requests against CSRF where applicable.
- Configure CORS to allow only the deployed frontend origin(s), plus local development origins.
- Do not store long-lived authentication tokens in `localStorage`.
- Rate-limit authentication endpoints where practical.
- Do not log passwords, tokens, or secrets.

Choose one coherent JWT transport strategy and document it. Do not mix cookie and bearer-token approaches inconsistently.

Guest mode is a frontend/demo experience and must not be implemented as a shared authenticated account.

### 6.2 Vocabulary management

A user can:

- Add a word or phrase manually.
- View their vocabulary list.
- Open a vocabulary entry.
- Edit all fields.
- Delete an entry after confirmation.
- Search by English word or translation.
- Filter by learning status and CEFR level.
- Sort and paginate the list.
- See a useful empty state when no words exist.

#### Vocabulary fields

| Field | Type | Required | Notes |
|---|---|---:|---|
| `id` | UUID | Yes | Primary identifier |
| `userId` | UUID | Yes | Owner |
| `word` | string | Yes | English word or phrase |
| `normalizedWord` | string | Yes | Normalized value for duplicate detection |
| `translation` | string | Yes | Russian translation for MVP |
| `definition` | text | No | English definition |
| `transcription` | string | No | Phonetic transcription |
| `partOfSpeech` | enum/string | No | Noun, verb, adjective, adverb, phrase, etc. |
| `example` | text | No | English example |
| `exampleTranslation` | text | No | Russian example translation |
| `level` | enum | No | A1, A2, B1, B2, C1, C2 |
| `status` | enum | Yes | NEW, LEARNING, MASTERED |
| `createdAt` | timestamp | Yes | Creation time |
| `updatedAt` | timestamp | Yes | Last update |

Use sensible maximum lengths and trim user input. Do not silently overwrite an existing word.

Duplicate detection should be scoped to the same user and use a normalized English word/phrase. Define normalization consistently (trim whitespace and case-fold; do not apply language-specific transformations without a product requirement). If a duplicate is detected, return a clear conflict response and let the user decide what to do.

Recommended endpoints:

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/vocabulary` | List, search, filter, sort, paginate |
| GET | `/api/v1/vocabulary/:id` | Get one entry |
| POST | `/api/v1/vocabulary` | Create entry |
| PATCH | `/api/v1/vocabulary/:id` | Update entry |
| DELETE | `/api/v1/vocabulary/:id` | Delete entry |

Example list query:

```text
GET /api/v1/vocabulary?search=run&status=LEARNING&level=B1&page=1&limit=20&sortBy=createdAt&sortOrder=DESC
```

Validate all query parameters and enforce a reasonable maximum page size.

### 6.3 Study experience

Provide a dedicated Study page where a registered user can start a session.

MVP exercise modes:

1. **English → Russian:** show the English word; user recalls the translation.
2. **Russian → English:** show the translation; user recalls the English word.
3. **Multiple choice:** show a prompt and a set of answer options.

Session setup should allow the user to select:

- Exercise mode.
- Number of words (use a sensible default and maximum).
- Optionally, a status filter (for example, New and Learning).

Study session flow:

1. User chooses a mode and starts a session.
2. Backend selects eligible vocabulary owned by that user.
3. Frontend displays one card/question at a time.
4. User reveals the answer or selects an option.
5. User marks the answer as known or not known, or the multiple-choice answer is evaluated.
6. The answer is submitted and recorded.
7. The next card is displayed.
8. At completion, show a summary.

Session UI should show:

- Current position and total cards.
- Progress indicator.
- Prompt.
- Answer reveal or multiple-choice options.
- Clear feedback after an answer.
- Next action.
- Completion summary with correct/incorrect counts.

Do not expose the answer in the initial question payload for multiple-choice mode in a way that makes it trivially available to the UI before the user answers. The backend should validate multiple-choice answers.

For self-assessment flashcards, the user is responsible for selecting “I Know” or “Don't Know”. Store the selected result as self-reported rather than claiming it is objectively correct.

### 6.4 Learning status and repetition

Statuses:

- `NEW`
- `LEARNING`
- `MASTERED`

MVP behavior:

- Newly created words start as `NEW`.
- During study, a “Don't Know” response moves a `NEW` word to `LEARNING`.
- An “I Know” response can move a `NEW` word to `LEARNING`; it should not immediately mark a word as `MASTERED`.
- A simple, documented rule may move a word from `LEARNING` to `MASTERED` after repeated successful self-assessments. Keep the threshold configurable in code and avoid overcomplicated scheduling.
- Users may manually change status from the vocabulary editor.

The MVP must not implement a full Spaced Repetition System. Keep answer history separate so that an SRS algorithm can be introduced later without changing the vocabulary model substantially.

### 6.5 Learning history and statistics

Persist completed study sessions and individual answers for registered users.

Show basic statistics:

- Total words.
- New words.
- Learning words.
- Mastered words.
- Sessions completed.
- Answers marked known / correct.
- Answers marked unknown / incorrect.
- Recent activity.

Statistics must be calculated for the current authenticated user only.

Avoid unnecessary analytics infrastructure. Basic database queries are sufficient for the MVP.

### 6.6 Dashboard

The dashboard should provide:

- Welcome message.
- Summary cards for total/new/learning/mastered words.
- A primary “Start Studying” action.
- A primary “Add Word” action.
- Recent learning activity or latest session.
- A useful empty state with a call to add the first word.

Do not overload the initial dashboard with charts or features outside the MVP.

### 6.7 AI vocabulary generator

Build the UI and backend provider abstraction now. The real OpenAI integration may be enabled later by adding environment configuration.

Generator parameters:

- Number of entries.
- CEFR level: A1, A2, B1, B2, C1, C2.
- Topic: Business, Daily Life, Technology, Travel, Education, Work, or a custom topic.
- Content type: word or phrase.

Generation workflow:

1. User opens AI Generator.
2. User selects parameters.
3. Frontend sends a request to the backend.
4. Backend invokes the configured AI provider.
5. Provider returns structured vocabulary.
6. Backend validates and normalizes the response.
7. Frontend displays generated entries.
8. User selects entries to keep.
9. User can edit selected entries.
10. User confirms saving.
11. Backend persists selected entries for the authenticated user.

Generated entries must never be saved automatically.

Generated entry fields:

- `word`
- `translation`
- `definition`
- `transcription`
- `partOfSpeech`
- `example`
- `exampleTranslation`
- `level`

Provider design:

```ts
export interface AIProvider {
  generateVocabulary(
    input: GenerateVocabularyInput,
  ): Promise<GeneratedVocabularyItem[]>;
}
```

Implement at least:

- `MockAIProvider`: returns deterministic, realistic sample data for local development and Guest preview.
- A provider selection/configuration mechanism.
- A clear error when a real provider is selected but its credentials are missing.

The OpenAI API key must be stored only in backend environment variables. Never expose it through Vite variables or frontend responses.

Suggested endpoints:

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/v1/ai/vocabulary/generate` | Generate vocabulary suggestions |
| POST | `/api/v1/ai/vocabulary/enrich` | Enrich an existing word with missing fields (optional MVP endpoint) |

For the MVP, the generator must work in mock mode. The real provider can be implemented behind the same interface when the API key is supplied.

### 6.8 Internationalization

Support:

- English (`en`)
- Russian (`ru`)

Requirements:

- Provide a language switcher.
- Persist the selected language for registered users.
- For guests, persist the selection locally.
- Translate navigation, buttons, labels, validation messages, and empty states.
- Do not translate user vocabulary automatically when switching UI language.
- Keep translation strings outside components.

---

## 7. UI and UX requirements

### 7.1 Main navigation

Recommended navigation:

- Dashboard
- My Vocabulary
- Study
- AI Generator
- Statistics
- Settings

Show authentication state clearly. In Guest mode, display a persistent “Guest Demo” indicator and a sign-up/sign-in call to action.

### 7.2 Design direction

Use a modern, clean, responsive interface suitable for desktop and mobile.

Design priorities:

- Clear visual hierarchy.
- Comfortable reading of English words and definitions.
- Large, readable flashcards.
- Obvious primary actions.
- Consistent spacing and typography.
- Accessible color contrast.
- Visible loading, success, empty, and error states.

Avoid excessive gradients, animations, decorative dashboards, and unnecessary visual complexity.

### 7.3 Required UI states

Every data-driven page must handle:

- Initial loading.
- Empty state.
- Error state with retry where appropriate.
- Success feedback.
- Form validation errors.
- Disabled/submitting state.

Use accessible labels and keyboard-friendly controls. Flashcards and quizzes should be usable without a mouse where practical.

---

## 8. Database model

Use PostgreSQL with TypeORM migrations. UUID primary keys are recommended.

### 8.1 User

Suggested columns:

- `id`
- `email` (unique, normalized)
- `passwordHash`
- `displayName`
- `preferredLanguage`
- `createdAt`
- `updatedAt`

Never return `passwordHash` in API responses.

### 8.2 Vocabulary

Suggested columns:

- `id`
- `userId` (foreign key to User)
- `word`
- `normalizedWord`
- `translation`
- `definition`
- `transcription`
- `partOfSpeech`
- `example`
- `exampleTranslation`
- `level`
- `status`
- `createdAt`
- `updatedAt`

Add a unique constraint on `(userId, normalizedWord)`.

Add indexes for common queries, such as:

- `(userId, createdAt)`
- `(userId, status)`
- `(userId, level)`
- Search fields as justified by the implementation.

### 8.3 LearningSession

Suggested columns:

- `id`
- `userId`
- `mode`
- `totalQuestions`
- `completedQuestions`
- `correctCount`
- `incorrectCount`
- `startedAt`
- `completedAt`

### 8.4 LearningAnswer

Suggested columns:

- `id`
- `sessionId`
- `userId`
- `vocabularyId`
- `answerType` (SELF_ASSESSMENT or MULTIPLE_CHOICE)
- `result` (KNOWN, UNKNOWN, CORRECT, INCORRECT)
- `createdAt`

Use foreign keys and indexes. Define deletion behavior explicitly. Deleting a vocabulary entry must not accidentally leave invalid references; either preserve historical answer snapshots or use a documented nullable/reference strategy.

### 8.5 Future-ready entities

Do not implement these unless needed for the MVP:

- SRS scheduling data.
- Vocabulary collections.
- Tags.
- AI generation history.
- Learning goals.
- Subscription plans.

Do not add speculative tables without a concrete requirement.

---

## 9. API conventions

Base path:

```text
/api/v1
```

General requirements:

- JSON request and response bodies.
- DTO validation on all write endpoints.
- Consistent error response format.
- Correct HTTP status codes.
- Pagination for list endpoints.
- Swagger documentation.
- Authentication and ownership checks on protected routes.
- Never trust client-supplied ownership identifiers.

Suggested error shape:

```json
{
  "statusCode": 400,
  "message": "Validation failed",
  "error": "Bad Request"
}
```

Use standard status codes, including:

- `200` successful read/update.
- `201` successful creation.
- `204` successful deletion where appropriate.
- `400` validation error.
- `401` unauthenticated.
- `403` authenticated but forbidden.
- `404` resource not found.
- `409` duplicate vocabulary entry.
- `429` rate limit exceeded.
- `500` unexpected server error.

Do not expose stack traces or internal details in production responses.

---

## 10. Security and privacy

Minimum requirements:

- Hash passwords using Argon2id or bcrypt with appropriate parameters.
- Keep secrets in environment variables.
- Never commit `.env` files.
- Validate and sanitize input.
- Enforce per-user data ownership in backend services.
- Configure restrictive CORS.
- Use HTTPS in production.
- Apply authentication rate limits.
- Avoid logging personal data, passwords, tokens, or API keys.
- Do not return secrets in configuration or health endpoints.
- Ensure guest mode cannot access protected user data.
- Add tests proving that one user cannot access another user's vocabulary or learning history.

---

## 11. Configuration

Provide `.env.example` files and validate required configuration at startup.

Example backend variables:

```env
NODE_ENV=development
PORT=3000

DATABASE_URL=postgresql://postgres:postgres@localhost:5432/vocabulary

JWT_ACCESS_SECRET=replace-me
JWT_ACCESS_TTL=15m

FRONTEND_ORIGIN=http://localhost:5173

AI_PROVIDER=mock
OPENAI_API_KEY=
OPENAI_MODEL=
```

The exact authentication variables depend on the chosen token strategy. Document all required variables.

Example frontend variables:

```env
VITE_API_URL=http://localhost:3000/api/v1
```

Only public configuration may use the `VITE_` prefix.

Never put secrets in frontend environment variables.

---

## 12. Local development

Provide Docker Compose for local PostgreSQL and any required local services.

Expected developer workflow should be documented and simple:

1. Install the documented Node.js version and pnpm.
2. Install dependencies.
3. Copy `.env.example` to the required local environment files.
4. Start PostgreSQL with Docker Compose.
5. Run database migrations.
6. Start the API.
7. Start the frontend.

Provide scripts for:

- `dev`
- `build`
- `lint`
- `typecheck`
- `test`
- `test:e2e` where implemented
- `migration:run`
- `migration:revert`

Do not use TypeORM `synchronize: true` outside disposable local experiments. Use migrations as the source of truth.

---

## 13. Deployment

### 13.1 Initial providers

| Component | Provider | Purpose |
|---|---|---|
| Frontend | Vercel | React/Vite static frontend |
| Backend | Render Free Web Service | NestJS API |
| Database | Neon Free | Managed PostgreSQL |
| Repository | GitHub | Source control and deployment trigger |

Free plans and quotas can change. Verify current provider limits before deployment. The application must not depend on a provider-specific feature.

### 13.2 Render backend requirements

- Provide a production Dockerfile or a documented native Node build/start configuration.
- Bind the server to `0.0.0.0`.
- Read the port from `process.env.PORT`.
- Run migrations as a controlled deployment/release step, not on every application request.
- Expose a lightweight health endpoint, for example `GET /api/v1/health`.
- Do not rely on local container storage for persistent data.
- Expect a free service to spin down after inactivity and the first request to take longer while it starts.
- Configure production environment variables in Render.

### 13.3 Vercel frontend requirements

- Configure the correct frontend root/build directory for the repository layout.
- Set `VITE_API_URL` to the deployed API base URL.
- Configure SPA route fallback if required by the Vite deployment setup.
- Do not include backend secrets in Vercel frontend variables.

### 13.4 Neon database requirements

- Use the standard PostgreSQL connection string.
- Support SSL configuration as required by Neon.
- Use migrations.
- Keep backups/export procedures documented.
- Avoid depending on Neon-only SQL features.

### 13.5 Portability

A move to another provider should require deployment/configuration changes, not business-logic changes.

Requirements:

- Standard PostgreSQL.
- Standard Docker image for the API.
- Environment-based configuration.
- No provider-specific SDK in core business modules.
- No persistent local filesystem dependency.
- Database migrations committed to source control.
- Documented PostgreSQL export/import procedure.
- Frontend and backend deploy independently.

---

## 14. Testing requirements

Add meaningful tests for critical behavior.

### Backend unit tests

At minimum:

- Vocabulary creation and validation.
- Duplicate detection per user.
- Vocabulary update and deletion.
- User ownership enforcement.
- Learning status transitions.
- Study answer recording.
- Statistics aggregation.
- Mock AI provider output validation.

### Backend integration/e2e tests

At minimum:

- Registration and login.
- Protected endpoint access.
- Vocabulary CRUD.
- User A cannot read, update, or delete User B's vocabulary.
- Learning session creation and answer submission.
- AI generator mock mode.

### Frontend tests

Test critical user flows:

- Registration/login forms.
- Vocabulary creation and editing.
- Vocabulary list empty/loading/error states.
- Flashcard answer reveal and self-assessment.
- Multiple-choice feedback.
- Guest mode navigation and demo behavior.
- Language switching.

Do not chase arbitrary test coverage percentages. Prioritize business rules and security boundaries.

---

## 15. Implementation plan

Implement in small, reviewable phases. Keep the application runnable at the end of each phase.

### Phase 0 — Project foundation

- Create repository structure and workspace configuration.
- Initialize React/Vite frontend.
- Initialize NestJS backend.
- Configure TypeScript strict mode, linting, formatting, and scripts.
- Add Docker Compose with PostgreSQL.
- Add environment configuration and validation.
- Add health endpoint.
- Add README and AGENTS.md.
- Confirm local startup and production builds.

**Acceptance criteria:** frontend and backend start locally; PostgreSQL is available through Docker Compose; configuration is documented.

### Phase 1 — Database and authentication

- Configure TypeORM.
- Create User entity and initial migration.
- Implement registration, login, logout, and current-user endpoint.
- Implement the selected secure token strategy.
- Add protected route/API handling.
- Add authentication tests.

**Acceptance criteria:** a user can register, sign in, retrieve their profile, and access protected endpoints; passwords are never stored or returned in plaintext.

### Phase 2 — Guest experience and application shell

- Build responsive application layout and navigation.
- Add English/Russian localization.
- Implement Guest entry.
- Add curated demo vocabulary and demo statistics.
- Add a visible Guest/Demo indicator.
- Ensure guest interactions cannot modify registered users' data.

**Acceptance criteria:** a visitor can explore the demo without an account; guest data is isolated; language switching works.

### Phase 3 — Vocabulary management

- Create Vocabulary entity and migration.
- Implement CRUD endpoints.
- Add per-user ownership checks.
- Implement search, filters, sorting, and pagination.
- Build vocabulary list and add/edit forms.
- Add duplicate handling.
- Add tests.

**Acceptance criteria:** authenticated users can manage only their own vocabulary; changes persist after refresh.

### Phase 4 — Study experience

- Create LearningSession and LearningAnswer entities.
- Implement session creation and answer submission.
- Implement English-to-Russian and Russian-to-English flashcards.
- Implement multiple-choice questions.
- Implement basic learning status transitions.
- Build session completion summary.
- Add tests.

**Acceptance criteria:** a registered user can complete all study modes and their session history is persisted.

### Phase 5 — Dashboard and statistics

- Implement dashboard summary endpoint.
- Implement statistics endpoint.
- Build summary cards and recent activity.
- Add empty states and loading/error handling.

**Acceptance criteria:** dashboard and statistics show data belonging only to the current user.

### Phase 6 — AI Generator mock implementation

- Define AI provider interface.
- Implement MockAIProvider.
- Implement generation endpoint and DTO validation.
- Build generation configuration form.
- Build generated results selection/editing flow.
- Save only user-selected entries after confirmation.
- Add duplicate handling and tests.

**Acceptance criteria:** AI Generator works without an API key and does not persist generated entries until the user confirms.

### Phase 7 — Deployment and documentation

- Add production Dockerfile/configuration for the API.
- Configure Render deployment.
- Configure Vercel deployment.
- Connect Neon PostgreSQL.
- Configure environment variables.
- Run migrations.
- Verify CORS, authentication, health endpoint, and production builds.
- Document deployment and database migration/backup procedures.

**Acceptance criteria:** the deployed application is usable end-to-end; a provider change does not require business-logic changes.

---

## 16. Out of scope for MVP

Do not implement these unless explicitly requested:

- Full Spaced Repetition System (Anki-like scheduling).
- Grammar courses.
- AI chat/conversation tutor.
- Speech recognition or pronunciation scoring.
- Audio generation.
- Browser extension.
- Mobile native application.
- Social features or shared public vocabulary.
- Subscriptions and payments.
- Admin panel.
- Microservices or event-driven infrastructure.
- Complex analytics and gamification.

Keep the architecture open to these features, but do not build speculative infrastructure for them.

---

## 17. Definition of Done

The MVP is complete when:

1. A visitor can enter Guest mode without registration.
2. Guest can explore demo vocabulary, flashcards, quizzes, and sample statistics.
3. A user can register, log in, and log out.
4. A registered user can create, view, edit, delete, search, and filter vocabulary.
5. Vocabulary data persists in PostgreSQL.
6. Users cannot access other users' vocabulary or learning history.
7. Flashcards work in both translation directions.
8. Multiple-choice exercises work.
9. Learning sessions and answers are persisted.
10. Basic statuses and statistics work.
11. AI Generator works with the mock provider.
12. Generated entries are editable and require explicit confirmation before saving.
13. English and Russian UI languages are available.
14. The project starts locally using the documented workflow and Docker Compose.
15. Automated tests cover critical business rules and authorization.
16. The application can be deployed to Vercel, Render, and Neon.
17. Deployment and database portability are documented.

---

## 18. Instructions for the coding agent

Before implementing:

1. Read this specification completely.
2. Inspect the existing repository before creating or changing files.
3. If the repository already contains code, preserve working functionality and adapt the plan rather than replacing it blindly.
4. Identify ambiguities or contradictions and ask only when they block a sound implementation decision.
5. Propose a short implementation plan for the current phase.

While implementing:

- Work phase by phase.
- Keep changes small and cohesive.
- Use strict TypeScript.
- Prefer readable, straightforward code over premature abstractions.
- Keep controllers thin and business logic in services.
- Validate all external input.
- Enforce authorization in the backend, not only in the UI.
- Add or update tests with each feature.
- Use migrations; do not rely on automatic schema synchronization.
- Never commit secrets.
- Do not add dependencies without a clear reason.
- Keep README and environment examples up to date.
- Do not implement out-of-scope roadmap features without approval.

After each phase:

1. Run linting.
2. Run type checking.
3. Run relevant tests.
4. Run production builds.
5. Report files changed, decisions made, commands executed, test results, and remaining issues.
6. Do not claim a check passed unless it was actually executed successfully.

If a requirement cannot be implemented as written, explain the constraint and propose the smallest maintainable alternative.
