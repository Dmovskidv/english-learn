import { request, setAccessToken, tryRefresh, type AuthSession, type UserProfile } from './api';
import type { UiLanguage } from '../hooks/use-language';
import { applyUserLanguage } from './i18n';
import { setGuestMode } from '../features/guest/guest-mode';

export interface RegisterInput {
  email: string;
  password: string;
  displayName: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

async function persistSession(session: AuthSession): Promise<AuthSession> {
  setAccessToken(session.accessToken);
  setGuestMode(false);
  applyUserLanguage(session.user.preferredLanguage);
  return session;
}

export const authApi = {
  register: (input: RegisterInput): Promise<AuthSession> =>
    request<AuthSession>('auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    }).then(persistSession),

  login: (input: LoginInput): Promise<AuthSession> =>
    request<AuthSession>('auth/login', {
      method: 'POST',
      body: JSON.stringify(input),
    }).then(persistSession),

  me: (): Promise<UserProfile> => request<UserProfile>('auth/me'),

  updateLanguage: (language: UiLanguage): Promise<UserProfile> =>
    request<UserProfile>('users/me', {
      method: 'PATCH',
      body: JSON.stringify({ preferredLanguage: language }),
    }),

  logout: async (): Promise<void> => {
    await request<void>('auth/logout', { method: 'POST' });
    setAccessToken(null);
  },

  /** Restores the access token from the refresh cookie (used on app bootstrap). */
  restoreSession: (): Promise<boolean> => tryRefresh(),
};
