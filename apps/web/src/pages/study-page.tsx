import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { authApi } from '../lib/auth';
import { studyApi, type StartedSession, type SessionMode } from '../lib/api';
import { useGuestMode } from '../features/guest/guest-mode';
import { demoVocabulary } from '../features/guest/demo-data';
import type { StudyMode } from '../features/study/study-engine';
import { StudySession } from '../components/study/study-session';
import { ServerStudySession } from '../components/study/server-study-session';
import { PageHeader } from '../components/page-header';
import { DemoBadge } from '../components/demo-badge';
import { SignedOutNotice } from '../components/layout/auth-notices';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Label } from '../components/ui/label';
import { cn } from '../lib/utils';

const MODES: Array<{ value: StudyMode; labelKey: string }> = [
  { value: 'en-ru', labelKey: 'study.modeEnRu' },
  { value: 'ru-en', labelKey: 'study.modeRuEn' },
  { value: 'multiple-choice', labelKey: 'study.modeMultiple' },
];

const COUNTS = [5, 10, 20] as const;
const STATUS_OPTIONS = ['NEW', 'LEARNING', 'MASTERED'] as const;

interface Setup {
  mode: SessionMode;
  count: number;
  statuses: string[];
}

const DEFAULT_SETUP: Setup = { mode: 'en-ru', count: 10, statuses: ['NEW', 'LEARNING'] };

export function StudyPage() {
  const { t } = useTranslation();
  const isGuest = useGuestMode();
  const meQuery = useQuery({ queryKey: ['me'], queryFn: () => authApi.me(), retry: false, staleTime: 60_000 });
  const signedIn = !isGuest && meQuery.data !== undefined && meQuery.data !== null;

  const [draft, setDraft] = useState<Setup>(DEFAULT_SETUP);
  const [started, setStarted] = useState<StartedSession | null>(null);

  const startMutation = useMutation({
    mutationFn: (setup: Setup) => studyApi.startSession(setup),
    onSuccess: (data) => setStarted(data),
  });

  function reset(): void {
    setStarted(null);
    startMutation.reset();
  }

  if (!isGuest && !signedIn && !meQuery.isPending) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8">
        <PageHeader title={t('study.title')} />
        <SignedOutNotice />
      </main>
    );
  }

  if (isGuest) {
    return <GuestStudyPage />;
  }

  if (!signedIn) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8">
        <PageHeader title={t('study.title')} />
        <p className="text-muted-foreground">{t('common.loading')}</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <PageHeader title={t('study.title')} />

      {!started ? (
        <Card>
          <CardContent className="flex flex-col gap-5 p-6">
            <div>
              <h2 className="mb-3 font-semibold">{t('study.chooseMode')}</h2>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {MODES.map((mode) => (
                  <button
                    key={mode.value}
                    type="button"
                    aria-pressed={draft.mode === mode.value}
                    onClick={() => setDraft((prev) => ({ ...prev, mode: mode.value }))}
                    className={cn(
                      'rounded-md border px-3 py-3 text-sm transition-colors',
                      draft.mode === mode.value
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'hover:border-primary/40 hover:bg-accent',
                    )}
                  >
                    {t(mode.labelKey)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h2 className="mb-3 font-semibold">{t('study.count')}</h2>
              <div className="flex gap-2">
                {COUNTS.map((count) => (
                  <button
                    key={count}
                    type="button"
                    aria-pressed={draft.count === count}
                    onClick={() => setDraft((prev) => ({ ...prev, count }))}
                    className={cn(
                      'rounded-md border px-4 py-2 text-sm transition-colors',
                      draft.count === count
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'hover:border-primary/40 hover:bg-accent',
                    )}
                  >
                    {count}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h2 className="mb-3 font-semibold">{t('study.statusFilter')}</h2>
              <div className="flex flex-wrap gap-4">
                {STATUS_OPTIONS.map((status) => (
                  <Label key={status} className="flex items-center gap-2 text-sm font-normal">
                    <input
                      type="checkbox"
                      checked={draft.statuses.includes(status)}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          statuses: e.target.checked
                            ? [...prev.statuses, status]
                            : prev.statuses.filter((s) => s !== status),
                        }))
                      }
                    />
                    {t(`vocabulary.status.${status}`)}
                  </Label>
                ))}
              </div>
              {draft.statuses.length === 0 && (
                <p className="mt-2 text-sm text-destructive">{t('study.selectStatusHint')}</p>
              )}
            </div>

            {startMutation.isError && (
              <p role="alert" className="text-sm text-destructive">
                {startMutation.error instanceof Error ? startMutation.error.message : t('study.serverError')}
              </p>
            )}

            <Button
              size="lg"
              disabled={startMutation.isPending || draft.statuses.length === 0}
              onClick={() => startMutation.mutate(draft)}
            >
              {startMutation.isPending ? t('study.creating') : t('study.start')}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-4">
          <ServerStudySession started={started} onExit={reset} />
        </div>
      )}
    </main>
  );
}

function GuestStudyPage() {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<{ mode: StudyMode; count: number }>({ mode: 'en-ru', count: 5 });
  const [setup, setSetup] = useState<{ mode: StudyMode; count: number } | null>(null);
  const [sessionKey, setSessionKey] = useState(0);

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <PageHeader title={t('study.title')} actions={<DemoBadge />} />

      {!setup ? (
        <section className="rounded-lg border bg-card p-6">
          <h2 className="mb-3 font-semibold">{t('study.chooseMode')}</h2>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {MODES.map((mode) => (
              <button
                key={mode.value}
                type="button"
                aria-pressed={draft.mode === mode.value}
                onClick={() => setDraft((prev) => ({ ...prev, mode: mode.value }))}
                className={cn(
                  'rounded border px-3 py-3 text-sm',
                  draft.mode === mode.value ? 'border-primary bg-primary/10' : 'hover:bg-accent',
                )}
              >
                {t(mode.labelKey)}
              </button>
            ))}
          </div>

          <h2 className="mb-3 mt-5 font-semibold">{t('study.count')}</h2>
          <div className="flex gap-2">
            {[5, 10].map((count) => (
              <button
                key={count}
                type="button"
                aria-pressed={draft.count === count}
                onClick={() => setDraft((prev) => ({ ...prev, count }))}
                className={cn(
                  'rounded border px-4 py-2 text-sm',
                  draft.count === count ? 'border-primary bg-primary/10' : 'hover:bg-accent',
                )}
              >
                {count}
              </button>
            ))}
          </div>

          <Button size="lg" className="mt-5" onClick={() => setSetup(draft)}>
            {t('study.start')}
          </Button>
        </section>
      ) : (
        <div className="flex flex-col gap-4">
          <StudySession
            key={sessionKey}
            cards={demoVocabulary}
            mode={setup.mode}
            count={setup.count}
            onRestart={() => {
              setSetup(null);
              setSessionKey((prev) => prev + 1);
            }}
          />
          <Button variant="ghost" className="self-start" onClick={() => setSetup(null)}>
            {t('study.backToSetup')}
          </Button>
        </div>
      )}
    </main>
  );
}
