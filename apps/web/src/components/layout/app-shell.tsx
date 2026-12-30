import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { authApi } from '../../lib/auth';
import { useGuestMode, setGuestMode } from '../../features/guest/guest-mode';
import { LanguageSwitcher } from '../language-switcher';
import { ThemeSwitcher } from '../theme-switcher';
import { Button } from '../ui/button';
import { cn } from '../../lib/utils';

const NAV_ITEMS = [
  { to: '/', labelKey: 'nav.dashboard', end: true },
  { to: '/vocabulary', labelKey: 'nav.vocabulary' },
  { to: '/study', labelKey: 'nav.study' },
  { to: '/ai-generator', labelKey: 'nav.aiGenerator' },
  { to: '/statistics', labelKey: 'nav.statistics' },
  { to: '/settings', labelKey: 'nav.settings' },
] as const;

export function AppShell() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const isGuest = useGuestMode();

  const meQuery = useQuery({
    queryKey: ['me'],
    queryFn: () => authApi.me(),
    retry: false,
    staleTime: 60_000,
  });

  const logoutMutation = useMutation({
    mutationFn: () => authApi.logout(),
    onSuccess: () => {
      queryClient.setQueryData(['me'], null);
      void queryClient.invalidateQueries({ queryKey: ['me'] });
      void navigate('/');
    },
  });

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 border-b bg-card/85 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          <Link to="/" className="flex items-center gap-2.5">
            <span
              aria-hidden
              className="grid size-8 place-items-center rounded-lg bg-primary text-xs font-bold text-primary-foreground"
            >
              En
            </span>
            <span className="font-display text-sm font-semibold tracking-tight">
              {t('app.title')}
            </span>
          </Link>

          <div className="ml-auto flex items-center gap-3">
            <LanguageSwitcher />
            <span aria-hidden className="h-5 w-px bg-border" />
            <ThemeSwitcher />
            {meQuery.data ? (
              <div className="flex items-center gap-2">
                <div className="flex min-w-0 flex-col items-end leading-tight">
                  <span className="text-sm font-medium text-foreground">{meQuery.data.displayName}</span>
                  <span className="truncate text-xs text-muted-foreground">{meQuery.data.email}</span>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={logoutMutation.isPending}
                  onClick={() => logoutMutation.mutate()}
                >
                  {t('auth.logoutAction')}
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Button asChild variant="ghost" size="sm">
                  <Link to="/login">{t('auth.loginAction')}</Link>
                </Button>
                <Button asChild size="sm">
                  <Link to="/register">{t('auth.registerAction')}</Link>
                </Button>
              </div>
            )}
          </div>

          <nav aria-label={t('nav.ariaLabel')} className="w-full">
            <div className="relative -mx-4 px-4">
              <ul className="flex gap-1 overflow-x-auto text-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {NAV_ITEMS.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={'end' in item && item.end}
                      className={({ isActive }) =>
                        cn(
                          'inline-block whitespace-nowrap rounded px-3 py-1.5',
                          isActive
                            ? 'bg-primary font-medium text-primary-foreground'
                            : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                        )
                      }
                    >
                      {t(item.labelKey)}
                    </NavLink>
                  </li>
                ))}
              </ul>
              {/* Edge fade hinting that the nav can be scrolled horizontally */}
              <div
                aria-hidden
                className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-linear-to-l from-card to-transparent"
              />
            </div>
          </nav>
        </div>
      </header>

      {isGuest && (
        <div className="border-b bg-warning/10 text-warning">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 text-sm">
            <span className="rounded bg-warning/25 px-2 py-0.5 text-xs font-semibold uppercase">
              {t('guest.active')}
            </span>
            <span>{t('guest.banner')}</span>
            <Link to="/register" className="font-medium underline">
              {t('guest.ctaRegister')}
            </Link>
            <button
              type="button"
              onClick={() => setGuestMode(false)}
              className="underline"
            >
              {t('guest.exit')}
            </button>
          </div>
        </div>
      )}

      <Outlet />
    </div>
  );
}
