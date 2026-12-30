import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { authApi } from '../lib/auth';
import i18n, { applyUserLanguage } from '../lib/i18n';
import type { UserProfile } from '../lib/api';

export type UiLanguage = 'en' | 'ru';

const LANGUAGES: UiLanguage[] = ['en', 'ru'];

/**
 * Language switching with persistence:
 * - guests: localStorage (handled by the i18n languageChanged listener);
 * - registered users: additionally synced to the server (spec §6.8).
 */
export function useLanguage() {
  const queryClient = useQueryClient();
  const { i18n: instance } = useTranslation();
  const language = (instance.language.startsWith('ru') ? 'ru' : 'en') as UiLanguage;

  const changeLanguage = (next: UiLanguage): void => {
    if (next === instance.language) return;
    void instance.changeLanguage(next);
    const user = queryClient.getQueryData<UserProfile>(['me']);
    if (user) {
      void authApi.updateLanguage(next).catch(() => undefined);
    }
  };

  return { language, changeLanguage, languages: LANGUAGES };
}

/** Applies the language stored on the user profile (after login/registration). */
export function syncLanguageFromUser(user: Pick<UserProfile, 'preferredLanguage'>): void {
  applyUserLanguage(user.preferredLanguage);
}

export { i18n };
