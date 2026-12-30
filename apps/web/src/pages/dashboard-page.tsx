import { Link } from 'react-router-dom';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { authApi } from '../lib/auth';
import { dashboardApi, type DashboardOverviewDto } from '../lib/api';
import { MODE_LABEL_KEYS } from '../lib/activity';
import { formatDate } from '../lib/format';
import { useGuestMode } from '../features/guest/guest-mode';
import { demoActivity, demoStats } from '../features/guest/demo-data';
import { setGuestMode } from '../features/guest/guest-mode';
import { StatCard } from '../components/stat-card';
import { DemoBadge } from '../components/demo-badge';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';

export function DashboardPage() {
  const { t } = useTranslation();
  const isGuest = useGuestMode();
  const meQuery = useQuery({ queryKey: ['me'], queryFn: () => authApi.me(), retry: false, staleTime: 60_000 });

  const signedIn = !isGuest && meQuery.data !== undefined && meQuery.data !== null;

  const overviewQuery = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => dashboardApi.overview(),
    enabled: signedIn,
    staleTime: 10_000,
  });

  if (isGuest) {
    return <GuestDashboard />;
  }

  if (signedIn && meQuery.data) {
    return <SignedInDashboard overviewQuery={overviewQuery} name={meQuery.data.displayName} />;
  }

  if (!signedIn && meQuery.isPending) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-12">
        <p className="text-center text-muted-foreground">{t('common.loading')}</p>
      </main>
    );
  }

  // Signed-out landing
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-12">
      <header className="text-center">
        <h1 className="font-display text-3xl font-semibold">{t('app.title')}</h1>
        <p className="mt-1 text-muted-foreground">{t('app.subtitle')}</p>
      </header>

      <section className="rounded-2xl border bg-linear-to-br from-primary/10 via-card to-card p-8 text-center">
        <div className="flex flex-wrap justify-center gap-2">
          <Button asChild size="lg">
            <Link to="/register">{t('auth.registerAction')}</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link to="/login">{t('auth.loginAction')}</Link>
          </Button>
          <Button
            variant="outline"
            size="lg"
            onClick={() => setGuestMode(true)}
            className="text-warning hover:bg-warning/10"
          >
            {t('guest.continue')}
          </Button>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">{t('guest.landingNote')}</p>
      </section>
    </main>
  );
}

interface SignedInDashboardProps {
  overviewQuery: UseQueryResult<DashboardOverviewDto, Error>;
  name: string;
}

function SignedInDashboard({ overviewQuery, name }: SignedInDashboardProps) {
  const { t, i18n } = useTranslation();
  const overview = overviewQuery.data;

  if (overviewQuery.isPending) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-8">
        <div className="h-8 w-64 animate-pulse rounded bg-muted" />
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      </main>
    );
  }

  if (overviewQuery.isError || !overview) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="mb-4 text-2xl font-bold">{t('dashboard.welcome', { name })}</h1>
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-2 p-4">
            <p className="text-sm text-destructive">{t('dashboard.loadError')}</p>
            <Button variant="outline" onClick={() => overviewQuery.refetch()}>{t('vocabulary.retry')}</Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  const isEmpty = overview.words.total === 0;

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <section className="rounded-2xl border bg-linear-to-br from-primary/10 via-card to-card p-6">
        <h1 className="text-2xl font-bold">{t('dashboard.welcome', { name })}</h1>
        <p className="mt-1 text-muted-foreground">{t('app.subtitle')}</p>
      </section>

      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label={t('dashboard.totalWords')} value={overview.words.total} tone="primary" />
        <StatCard label={t('dashboard.new')} value={overview.words.new} tone="success" />
        <StatCard label={t('dashboard.learning')} value={overview.words.learning} tone="warning" />
        <StatCard label={t('dashboard.mastered')} value={overview.words.mastered} tone="info" />
      </dl>

      {isEmpty ? (
        <section className="mt-6 rounded-lg border border-dashed bg-card p-6 text-center">
          <h2 className="font-semibold">{t('dashboard.emptyTitle')}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t('dashboard.emptyText')}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Button asChild size="lg">
              <Link to="/vocabulary">{t('dashboard.addWord')}</Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link to="/ai-generator">{t('nav.aiGenerator')}</Link>
            </Button>
          </div>
        </section>
      ) : (
        <div className="mt-6 flex flex-wrap gap-2">
          <Button asChild size="lg">
            <Link to="/study">{t('dashboard.startStudying')}</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link to="/vocabulary">{t('dashboard.addWord')}</Link>
          </Button>
        </div>
      )}

      <section className="mt-6 rounded-lg border bg-card p-4">
        <h2 className="mb-2 font-semibold">{t('dashboard.recentSessionsTitle')}</h2>
        {overview.recentSessions.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('dashboard.noActivity')}</p>
        ) : (
          <ul className="flex flex-col divide-y text-sm">
            {overview.recentSessions.map((session) => (
              <li key={session.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="text-foreground">{t(MODE_LABEL_KEYS[session.mode] ?? 'activity.session')}</span>
                <span className="text-muted-foreground">
                  {t('dashboard.sessionResult', {
                    correct: session.correctCount,
                    total: session.totalQuestions,
                  })}
                </span>
                <time className="text-xs text-muted-foreground/70">{formatDate(session.startedAt, i18n.language)}</time>
              </li>
            ))}
          </ul>
        )}
      </section>

      {overview.recentWords.length > 0 && (
        <section className="mt-4 rounded-lg border bg-card p-4">
          <h2 className="mb-2 font-semibold">{t('dashboard.recentWordsTitle')}</h2>
          <ul className="flex flex-wrap gap-2 text-sm">
            {overview.recentWords.map((word) => (
              <li key={word.id} className="rounded-md border bg-primary/5 px-2 py-1">
                <Link to="/vocabulary" className="text-foreground hover:text-primary hover:underline">
                  {word.word}
                </Link>
                {word.level && <span className="ml-1 text-xs text-muted-foreground/70">{word.level}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

function GuestDashboard() {
  const { t } = useTranslation();
  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <section className="rounded-2xl border bg-linear-to-br from-warning/10 via-card to-card p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-bold">{t('dashboard.welcomeGuest')}</h1>
          <DemoBadge />
        </div>
        <p className="mt-1 text-muted-foreground">{t('guest.bannerShort')}</p>
      </section>

      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label={t('dashboard.totalWords')} value={demoStats.totalWords} tone="primary" />
        <StatCard label={t('dashboard.new')} value={demoStats.newWords} tone="success" />
        <StatCard label={t('dashboard.learning')} value={demoStats.learningWords} tone="warning" />
        <StatCard label={t('dashboard.mastered')} value={demoStats.masteredWords} tone="info" />
      </dl>

      <div className="mt-6 flex flex-wrap gap-2">
        <Button asChild size="lg">
          <Link to="/study">{t('dashboard.startStudying')}</Link>
        </Button>
        <Button asChild variant="outline" size="lg">
          <Link to="/vocabulary">{t('dashboard.exploreVocabulary')}</Link>
        </Button>
      </div>

      <section className="mt-6 rounded-lg border bg-card p-4">
        <h2 className="mb-2 font-semibold">{t('dashboard.recentActivity')}</h2>
        <ul className="flex flex-col divide-y text-sm">
          {demoActivity.map((entry) => (
            <li key={entry.date} className="flex items-center justify-between gap-3 py-2">
              <span className="text-foreground">{t(entry.activityKey, { defaultValue: entry.activityKey })}</span>
              <span className="text-muted-foreground">{entry.detail}</span>
              <time className="text-xs text-muted-foreground/70">{entry.date}</time>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
