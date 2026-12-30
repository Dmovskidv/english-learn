import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { authApi } from '../lib/auth';
import { dashboardApi } from '../lib/api';
import { MODE_LABEL_KEYS } from '../lib/activity';
import { formatDate } from '../lib/format';
import { useGuestMode } from '../features/guest/guest-mode';
import { demoActivity, demoStats } from '../features/guest/demo-data';
import { PageHeader } from '../components/page-header';
import { StatCard } from '../components/stat-card';
import { DemoBadge } from '../components/demo-badge';
import { SignedOutNotice, GuestRegisterCta } from '../components/layout/auth-notices';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';

export function StatisticsPage() {
  const { t, i18n } = useTranslation();
  const isGuest = useGuestMode();
  const meQuery = useQuery({ queryKey: ['me'], queryFn: () => authApi.me(), retry: false, staleTime: 60_000 });
  const signedIn = !isGuest && meQuery.data !== undefined && meQuery.data !== null;

  const overviewQuery = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => dashboardApi.overview(),
    enabled: signedIn,
    staleTime: 10_000,
  });

  if (!isGuest && !signedIn && !meQuery.isPending) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-8">
        <PageHeader title={t('stats.title')} />
        <SignedOutNotice />
      </main>
    );
  }

  if (isGuest) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-8">
        <PageHeader title={t('stats.title')} actions={<DemoBadge />} />

        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard label={t('stats.totalWords')} value={demoStats.totalWords} tone="primary" />
          <StatCard label={t('stats.newWords')} value={demoStats.newWords} tone="success" />
          <StatCard label={t('stats.learningWords')} value={demoStats.learningWords} tone="warning" />
          <StatCard label={t('stats.masteredWords')} value={demoStats.masteredWords} tone="info" />
          <StatCard label={t('stats.sessionsCompleted')} value={demoStats.sessionsCompleted} tone="primary" />
          <StatCard label={t('stats.known')} value={demoStats.knownAnswers} tone="success" />
          <StatCard label={t('stats.unknown')} value={demoStats.unknownAnswers} tone="destructive" />
        </dl>

        <section className="mt-6 rounded-lg border bg-card p-4">
          <h2 className="mb-2 font-semibold">{t('stats.recentActivity')}</h2>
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

        <GuestRegisterCta />
      </main>
    );
  }

  const overview = overviewQuery.data;

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <PageHeader title={t('stats.title')} />

      {overviewQuery.isPending && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      )}

      {overviewQuery.isError && (
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-2 p-4">
            <p className="text-sm text-destructive">{t('dashboard.loadError')}</p>
            <Button variant="outline" onClick={() => overviewQuery.refetch()}>{t('vocabulary.retry')}</Button>
          </CardContent>
        </Card>
      )}

      {overview && (
        <>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard label={t('stats.totalWords')} value={overview.words.total} tone="primary" />
            <StatCard label={t('stats.newWords')} value={overview.words.new} tone="success" />
            <StatCard label={t('stats.learningWords')} value={overview.words.learning} tone="warning" />
            <StatCard label={t('stats.masteredWords')} value={overview.words.mastered} tone="info" />
            <StatCard label={t('stats.sessionsCompleted')} value={overview.sessionsCompleted} tone="primary" />
            <StatCard label={t('stats.known')} value={overview.answers.known} tone="success" />
            <StatCard label={t('stats.unknown')} value={overview.answers.unknown} tone="destructive" />
          </dl>

          <section className="mt-6 rounded-lg border bg-card p-4">
            <h2 className="mb-2 font-semibold">{t('stats.recentActivity')}</h2>
            {overview.recentSessions.length === 0 && overview.recentWords.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('stats.noActivity')}</p>
            ) : (
              <ul className="flex flex-col divide-y text-sm">
                {overview.recentSessions.map((session) => (
                  <li key={session.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span className="text-foreground">{t(MODE_LABEL_KEYS[session.mode] ?? 'activity.session')}</span>
                    <span className="text-muted-foreground">
                      {t('dashboard.sessionResult', { correct: session.correctCount, total: session.totalQuestions })}
                    </span>
                    <time className="text-xs text-muted-foreground/70">{formatDate(session.startedAt, i18n.language)}</time>
                  </li>
                ))}
                {overview.recentWords.map((word) => (
                  <li key={word.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span className="text-foreground">{t('activity.added')}</span>
                    <span className="text-muted-foreground">{word.word}</span>
                    <time className="text-xs text-muted-foreground/70">{formatDate(word.createdAt, i18n.language)}</time>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {overview.words.total === 0 && (
            <p className="mt-4 text-sm text-muted-foreground">
              <Link to="/vocabulary" className="underline">{t('dashboard.addWord')}</Link> — {t('dashboard.emptyText')}
            </p>
          )}
        </>
      )}
    </main>
  );
}
