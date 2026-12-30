import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../ui/button';
import {
  studyApi,
  type StartedSession,
  type StudyQuestion,
} from '../../lib/api';
import { cn } from '../../lib/utils';

interface ServerStudySessionProps {
  started: StartedSession;
  onExit: () => void;
}

type Phase = 'question' | 'revealed' | 'feedback' | 'summary';

/**
 * Study session player backed by a persisted server session (Phase 4).
 * Flashcards reveal the answer provided by the server; multiple-choice
 * answers are validated server-side — the UI never knows the correct
 * option before answering.
 */
export function ServerStudySession({ started, onExit }: ServerStudySessionProps) {
  const { t } = useTranslation();
  const questions = started.questions;

  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('question');
  const [selected, setSelected] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ result: string; correctAnswer?: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const question = questions[index] as StudyQuestion | undefined;
  const mode = started.session.mode;
  const isLast = index === questions.length - 1;

  const isKnown = (result: string): boolean => result === 'KNOWN' || result === 'CORRECT';

  async function submit(input: { result?: 'KNOWN' | 'UNKNOWN'; choice?: string }): Promise<void> {
    if (!question || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const response = await studyApi.submitAnswer(started.session.id, {
        vocabularyId: question.vocabularyId,
        answerType: mode === 'multiple-choice' ? 'MULTIPLE_CHOICE' : 'SELF_ASSESSMENT',
        result: input.result,
        choice: input.choice,
      });
      setFeedback({ result: response.result, correctAnswer: response.correctAnswer });
      if (response.session.completedAt) {
        setPhase('summary');
      } else {
        setPhase('feedback');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSubmitting(false);
    }
  }

  function goNext(): void {
    setSelected(null);
    setFeedback(null);
    if (phase === 'summary') return;
    setIndex((prev) => prev + 1);
    setPhase('question');
  }

  // Keyboard: Space/Enter reveal flashcards, 1–4 select MC options.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent): void {
      if (phase === 'summary' || phase === 'feedback' || !question || submitting) return;
      if (mode !== 'multiple-choice' && (event.key === ' ' || event.key === 'Enter')) {
        event.preventDefault();
        setPhase('revealed');
      }
      if (mode === 'multiple-choice') {
        const digit = Number(event.key);
        if (digit >= 1 && digit <= (question.options?.length ?? 0)) {
          const option = question.options?.[digit - 1];
          if (option !== undefined) {
            setSelected(option);
            void submit({ choice: option });
          }
        }
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, mode, question, submitting]);

  if (phase === 'summary') {
    const session = started.session;
    const total = session.totalQuestions;
    const correct = session.correctCount;
    return (
      <section className="rounded-lg border bg-card p-6 text-center">
        <h2 className="text-lg font-semibold">{t('study.summaryTitle')}</h2>
        <p className="mt-2 font-display text-3xl font-bold text-primary">
          {correct} / {total}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">{t('study.summaryCorrect', { correct, total })}</p>
        <div className="mt-4 flex justify-center gap-2">
          <Button size="lg" onClick={onExit}>{t('study.again')}</Button>
        </div>
      </section>
    );
  }

  if (!question) return null;

  const prompt = mode === 'ru-en' ? question.translation : question.word;
  const revealedAnswer = mode === 'ru-en' ? question.word : question.translation;

  return (
    <section className="rounded-lg border bg-card p-6">
      <header className="mb-4 flex items-center justify-between text-sm text-muted-foreground">
        <span>{t('study.progress', { current: index + 1, total: questions.length })}</span>
      </header>

      <div className="mx-auto w-full max-w-md">
        {mode !== 'multiple-choice' ? (
          // Flashcard: the prompt is the front face, the answer flips in on the back.
          <div className="perspective-card h-72 w-full">
            <div className="flip-inner relative h-full w-full" data-flipped={phase !== 'question'}>
              <div className="flip-face absolute inset-0 flex flex-col items-center justify-center gap-6 rounded-xl border-2 border-primary/15 bg-linear-to-b from-card to-primary/5 p-6 text-center shadow-sm">
                <p className="font-display text-3xl font-semibold break-words">{prompt}</p>
                <Button size="lg" onClick={() => setPhase('revealed')}>{t('study.reveal')}</Button>
              </div>
              <div className="flip-face flip-face-back absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-primary/15 bg-linear-to-b from-card to-primary/5 p-6 text-center shadow-sm">
                <p className="text-xs text-muted-foreground">{prompt}</p>
                <p className="text-2xl font-bold text-primary">{revealedAnswer}</p>

                {phase === 'revealed' && (
                  <>
                    <div className="mt-2 flex gap-2">
                      <Button
                        size="lg"
                        disabled={submitting}
                        onClick={() => void submit({ result: 'KNOWN' })}
                        className="bg-success text-success-foreground hover:bg-success/90"
                      >
                        {t('study.iKnow')}
                      </Button>
                      <Button
                        size="lg"
                        disabled={submitting}
                        onClick={() => void submit({ result: 'UNKNOWN' })}
                        className="bg-destructive text-white hover:bg-destructive/90"
                      >
                        {t('study.iDontKnow')}
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">{t('study.selfAssessed')}</p>
                  </>
                )}

                {phase === 'feedback' && feedback && (
                  <>
                    <p
                      role="status"
                      className={cn(
                        'mt-2 text-sm font-medium',
                        isKnown(feedback.result) ? 'text-success' : 'text-destructive',
                      )}
                    >
                      {isKnown(feedback.result) ? t('study.correct') : t('study.incorrect')}
                    </p>
                    {feedback.correctAnswer && !isKnown(feedback.result) && (
                      <p className="text-sm text-muted-foreground">
                        {t('study.correctAnswer', { answer: feedback.correctAnswer })}
                      </p>
                    )}
                    <Button size="lg" className="mt-2" onClick={goNext}>
                      {isLast ? t('study.finish') : t('study.next')}
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="rounded-xl border-2 border-primary/15 bg-linear-to-b from-card to-primary/5 p-6 text-center shadow-sm">
              <p className="font-display text-3xl font-semibold break-words">{prompt}</p>
            </div>
            <ul className="mt-4 grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
              {question.options?.map((option, i) => {
                const isChosen = selected === option;
                const isCorrectOption = feedback?.correctAnswer === option;
                const isWrongChoice = phase === 'feedback' && isChosen && !isCorrectOption;
                return (
                  <li key={option}>
                    <button
                      type="button"
                      disabled={phase === 'feedback' || submitting}
                      onClick={() => {
                        setSelected(option);
                        void submit({ choice: option });
                      }}
                      className={cn(
                        'w-full rounded border px-3 py-2 text-sm',
                        isCorrectOption && 'border-success bg-success/10 text-success',
                        isWrongChoice && 'border-destructive bg-destructive/10 text-destructive',
                        !isCorrectOption && !isWrongChoice && 'hover:bg-accent',
                      )}
                    >
                      {option}
                      <span className="ml-2 text-xs text-muted-foreground/70">{i + 1}</span>
                    </button>
                  </li>
                );
              })}
            </ul>

            {phase === 'feedback' && feedback && (
              <>
                <p
                  role="status"
                  className={cn(
                    'mt-4 text-sm font-medium',
                    isKnown(feedback.result) ? 'text-success' : 'text-destructive',
                  )}
                >
                  {isKnown(feedback.result) ? t('study.correct') : t('study.incorrect')}
                </p>
                {feedback.correctAnswer && !isKnown(feedback.result) && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    {t('study.correctAnswer', { answer: feedback.correctAnswer })}
                  </p>
                )}
                <Button size="lg" className="mt-2" onClick={goNext}>
                  {isLast ? t('study.finish') : t('study.next')}
                </Button>
              </>
            )}
          </>
        )}

        {error && (
          <p role="alert" className="mt-4 text-sm text-destructive">
            {error}
          </p>
        )}
      </div>

      <div
        role="progressbar"
        aria-label={t('study.progressBar')}
        aria-valuemin={1}
        aria-valuemax={questions.length}
        aria-valuenow={index + 1}
        className="mt-4 h-1.5 w-full overflow-hidden rounded bg-muted"
      >
        <div
          className="h-full bg-linear-to-r from-success via-primary to-info transition-all"
          style={{ width: `${((index + 1) / questions.length) * 100}%` }}
        />
      </div>
    </section>
  );
}
