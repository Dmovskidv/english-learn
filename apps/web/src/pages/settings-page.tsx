import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { authApi } from '../lib/auth';
import { useGuestMode, setGuestMode } from '../features/guest/guest-mode';
import { LanguageSwitcher } from '../components/language-switcher';
import { ThemeSwitcher } from '../components/theme-switcher';
import { PageHeader } from '../components/page-header';
import { GuestRegisterCta } from '../components/layout/auth-notices';

export function SettingsPage() {
  const { t } = useTranslation();
  const isGuest = useGuestMode();
  const meQuery = useQuery({ queryKey: ['me'], queryFn: () => authApi.me(), retry: false, staleTime: 60_000 });
  const user = meQuery.data;

  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <PageHeader title={t('settings.title')} />

      <section className="rounded-lg border bg-card p-4">
        <h2 className="mb-2 font-semibold">{t('settings.language')}</h2>
        <div className="flex items-center gap-3">
          <LanguageSwitcher />
          <p className="text-sm text-muted-foreground">
            {user ? t('settings.languageNoteUser') : t('settings.languageNoteGuest')}
          </p>
        </div>
      </section>

      <section className="mt-4 rounded-lg border bg-card p-4">
        <h2 className="mb-2 font-semibold">{t('settings.theme')}</h2>
        <ThemeSwitcher />
      </section>

      {user && (
        <section className="mt-4 rounded-lg border bg-card p-4">
          <h2 className="mb-2 font-semibold">{t('settings.profile')}</h2>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="text-muted-foreground">{t('auth.displayName')}</dt>
            <dd>{user.displayName}</dd>
            <dt className="text-muted-foreground">{t('auth.email')}</dt>
            <dd>{user.email}</dd>
          </dl>
        </section>
      )}

      {isGuest && (
        <section className="mt-4 rounded-lg border border-warning/40 bg-warning/10 p-4">
          <h2 className="mb-2 font-semibold text-warning">{t('guest.active')}</h2>
          <p className="text-sm text-warning">{t('settings.guestNote')}</p>
          <div className="mt-3 flex gap-2">
            <GuestRegisterCta />
            <button
              type="button"
              onClick={() => setGuestMode(false)}
              className="text-sm text-warning underline"
            >
              {t('guest.exit')}
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
