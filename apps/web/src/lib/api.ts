const API_URL = import.meta.env.VITE_API_URL;

// --- Server wake-up tracking ---
// The backend on the Render free tier spins down after inactivity; the first
// request then hangs up to ~60s while the instance wakes up. Track that state
// so the UI can show a "server is waking up" indicator instead of silence.

export type ServerStatus = 'idle' | 'waking' | 'awake';

/** How long a request may hang before we assume the server is waking up. */
const WAKE_HINT_DELAY_MS = 4000;

let serverStatus: ServerStatus = 'idle';
const serverStatusListeners = new Set<(status: ServerStatus) => void>();

export function getServerStatus(): ServerStatus {
  return serverStatus;
}

export function onServerStatus(listener: (status: ServerStatus) => void): () => void {
  serverStatusListeners.add(listener);
  return () => {
    serverStatusListeners.delete(listener);
  };
}

function setServerStatus(status: ServerStatus): void {
  if (serverStatus === 'awake' || serverStatus === status) {
    return;
  }
  serverStatus = status;
  for (const listener of serverStatusListeners) {
    listener(status);
  }
}

/** Fire-and-forget health ping: starts waking the backend while the user is on the page. */
export function pingServer(): void {
  if (serverStatus === 'awake') {
    return;
  }
  void fetch(`${API_URL}/health`, { credentials: 'include' })
    .then((response) => {
      if (response.ok) {
        setServerStatus('awake');
      }
    })
    .catch(() => undefined);
}

/**
 * Access token lives in memory only (never localStorage). It is restored
 * after a page reload by silently calling POST /auth/refresh, which uses
 * the HttpOnly refresh cookie.
 */
let accessToken: string | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  preferredLanguage: string;
}

export interface AuthSession {
  user: UserProfile;
  accessToken: string;
}

async function parseError(response: Response): Promise<Error> {
  const body = (await response.json().catch(() => null)) as { message?: string | string[] } | null;
  const message = body?.message;
  const text = Array.isArray(message) ? message.join('; ') : (message ?? `API error: ${response.status}`);
  return new Error(text);
}

async function request<T>(
  path: string,
  init: RequestInit = {},
  allowRetry = true,
  networkRetry = false,
): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  const wakeTimer = setTimeout(() => setServerStatus('waking'), WAKE_HINT_DELAY_MS);
  let response: Response;
  try {
    response = await fetch(`${API_URL}/${path}`, { ...init, headers, credentials: 'include' });
  } catch (error) {
    // Render can drop the very first request after a cold start — retry once.
    if (!networkRetry && error instanceof TypeError) {
      return request<T>(path, init, allowRetry, true);
    }
    throw error;
  } finally {
    clearTimeout(wakeTimer);
  }
  setServerStatus('awake');

  // Transparently recover from an expired access token by refreshing once.
  if (response.status === 401 && allowRetry && accessToken !== null) {
    if (await tryRefresh()) {
      return request<T>(path, init, false);
    }
  }

  if (!response.ok) {
    throw await parseError(response);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export async function tryRefresh(): Promise<boolean> {
  try {
    const session = await request<AuthSession>('auth/refresh', { method: 'POST' }, false);
    accessToken = session.accessToken;
    return true;
  } catch {
    accessToken = null;
    return false;
  }
}

export type WordStatus = 'NEW' | 'LEARNING' | 'MASTERED';
export type WordLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export interface VocabularyItem {
  id: string;
  word: string;
  translation: string;
  definition: string | null;
  transcription: string | null;
  partOfSpeech: string | null;
  example: string | null;
  exampleTranslation: string | null;
  level: string | null;
  status: WordStatus;
  createdAt: string;
  updatedAt: string;
}

export interface VocabularyInput {
  word: string;
  translation: string;
  definition?: string;
  transcription?: string;
  partOfSpeech?: string;
  example?: string;
  exampleTranslation?: string;
  level?: string;
  status?: WordStatus;
}

export interface VocabularyListQuery {
  search?: string;
  status?: string;
  level?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
}

export interface VocabularyPage {
  items: VocabularyItem[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

function cleanQuery(query: VocabularyListQuery): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== '' && value !== null) {
      params.set(key, String(value));
    }
  }
  return params;
}

export const vocabularyApi = {
  list: (query: VocabularyListQuery): Promise<VocabularyPage> =>
    request<VocabularyPage>(`vocabulary?${cleanQuery(query).toString()}`),

  get: (id: string): Promise<VocabularyItem> => request<VocabularyItem>(`vocabulary/${id}`),

  create: (input: VocabularyInput): Promise<VocabularyItem> =>
    request<VocabularyItem>('vocabulary', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  update: (id: string, input: Partial<VocabularyInput>): Promise<VocabularyItem> =>
    request<VocabularyItem>(`vocabulary/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),

  remove: async (id: string): Promise<void> => {
    await request<void>(`vocabulary/${id}`, { method: 'DELETE' });
  },
};

// --- Study sessions (Phase 4) ---

export type SessionMode = 'en-ru' | 'ru-en' | 'multiple-choice';

export interface StudySessionDto {
  id: string;
  mode: SessionMode;
  totalQuestions: number;
  completedQuestions: number;
  correctCount: number;
  incorrectCount: number;
  startedAt: string;
  completedAt: string | null;
}

export interface StudyQuestion {
  vocabularyId: string;
  /** en-ru / multiple-choice prompt. */
  word?: string;
  /** ru-en prompt. */
  translation?: string;
  /** multiple-choice options; the correct one is not identifiable client-side. */
  options?: string[];
}

export interface StartSessionInput {
  mode: SessionMode;
  count?: number;
  statuses?: string[];
}

export interface StartedSession {
  session: StudySessionDto;
  questions: StudyQuestion[];
}

export interface SubmitAnswerInput {
  vocabularyId: string;
  answerType: 'SELF_ASSESSMENT' | 'MULTIPLE_CHOICE';
  result?: 'KNOWN' | 'UNKNOWN';
  choice?: string;
}

export interface SubmitAnswerResponse {
  result: 'KNOWN' | 'UNKNOWN' | 'CORRECT' | 'INCORRECT';
  correctAnswer?: string;
  session: StudySessionDto;
}

export const studyApi = {
  startSession: (input: StartSessionInput): Promise<StartedSession> =>
    request<StartedSession>('study/sessions', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  getSummary: (sessionId: string): Promise<StudySessionDto> =>
    request<StudySessionDto>(`study/sessions/${sessionId}`),

  submitAnswer: (sessionId: string, input: SubmitAnswerInput): Promise<SubmitAnswerResponse> =>
    request<SubmitAnswerResponse>(`study/sessions/${sessionId}/answers`, {
      method: 'POST',
      body: JSON.stringify(input),
    }),
};

// --- Dashboard & statistics (Phase 5) ---

export interface DashboardOverviewDto {
  words: {
    total: number;
    new: number;
    learning: number;
    mastered: number;
  };
  sessionsCompleted: number;
  answers: {
    known: number;
    unknown: number;
  };
  recentSessions: Array<{
    id: string;
    mode: string;
    totalQuestions: number;
    completedQuestions: number;
    correctCount: number;
    incorrectCount: number;
    startedAt: string;
    completedAt: string | null;
  }>;
  recentWords: Array<{
    id: string;
    word: string;
    level: string | null;
    status: string;
    createdAt: string;
  }>;
}

export const dashboardApi = {
  overview: (): Promise<DashboardOverviewDto> => request<DashboardOverviewDto>('dashboard'),
};

// --- AI generator (Phase 6) ---

export interface GeneratedVocabularyItem {
  word: string;
  translation: string;
  definition: string;
  transcription: string;
  partOfSpeech: string;
  example: string;
  exampleTranslation: string;
  level: string;
}

export const aiApi = {
  generate: (input: {
    count: number;
    level: string;
    topic: string;
    contentType: 'word' | 'phrase';
  }): Promise<{ items: GeneratedVocabularyItem[] }> =>
    request<{ items: GeneratedVocabularyItem[] }>('ai/vocabulary/generate', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  enrich: (input: { word: string; translation?: string }): Promise<GeneratedVocabularyItem> =>
    request<GeneratedVocabularyItem>('ai/vocabulary/enrich', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
};

export { request };
