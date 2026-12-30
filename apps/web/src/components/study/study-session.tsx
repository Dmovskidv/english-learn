import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { buildQuestions, isAnswerCorrect, type StudyMode } from '../../features/study/study-engine';
import type { DemoWord } from '../../features/guest/demo-data';
import { Button } from '../ui/button';
import { cn } from '../../lib/utils';

interface StudySessionProps {
  cards: DemoWord[];
  mode: StudyMode;
  count: number;
  onRestart: () => void;
}

type Phase = 'question' | 'revealed' | 'feedback' | 'summary';

/**
 * Client-side study session player (used for the Guest demo; the same flow
 * will be wired to persisted backend sessions in Phase 4).
 */
export function StudySession({ cards, mode, count, onRestart }: StudySessionProps) {
  const { t } = useTranslation();
  const questions = useMemo(() => buildQuestions(cards, mode, count), [cards, mode, count]);

  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('question');
  const [selected, setSelected] = useState<string | null>(null);
  const [results, setResults] = useState<boolean[]>([]);

  const question = questions[index];
  const isLast = index === questions.length - 1;

  function recordAnswer(correct: boolean): void {
    setResults((prev) => [...prev, correct]);
  }

  function goNext(): void {
    setSelected(null);
    if (isLast) {
      setPhase('summary');
    } else {
      setIndex((prev) => prev + 1);
      setPhase('question');
    }
  }

  // Keyboard support: Space/Enter reveals flashcards, 1–4 pick MC options.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent): void {
      if (phase === 'summary' || !question) return;
      if (mode !== 'multiple-choice') {
        if (phase === 'question' && (event.key === ' ' || event.key === 'Enter')) {
          event.preventDefault();
          setPhase('revealed');
        }
        return;
      }
      const digit = Number(event.key);
      if (phase === 'question' && digit >= 1 && digit <= 4) {
        const option = question.options?.[digit - 1];
        if (option !== undefined) {
          setSelected(option);
          recordAnswer(isAnswerCorrect(question, option));
          setPhase('feedback');
        }
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- recordAnswer is stable in practice
  }, [phase, mode, question]);

  if (phase === 'summary') {
    const correct = results.filter(Boolean).length;
    return (
      <section className="rounded-lg border bg-card p-6 text-center">
        <h2 className="text-lg font-semibold">{t('study.summaryTitle')}</h2>
        <p className="mt-2 font-display text-3xl font-bold text-primary">
          {correct} / {results.length}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">{t('study.summaryCorrect', { correct, total: results.length })}</p>
        <div className="mt-4 flex justify-center gap-2">
          <Button size="lg" onClick={onRestart}>
            {t('study.again')}
          </Button>
        </div>
      </section>
    );
  }

  if (!question) return null;

  const isCorrect = selected !== null ? selected === question.answer : null;

  return (
    <section className="rounded-lg border bg-card p-6">
      <header className="mb-4 flex items-center justify-between text-sm text-muted-foreground">
        <span>
          {t('study.progress', { current: index + 1, total: questions.length })}
        </span>
        <span className="rounded bg-primary/10 px-2 py-0.5 text-xs font-medium uppercase text-primary">{question.card.level}</span>
      </header>

      <div className="mx-auto w-full max-w-md">
        {mode !== 'multiple-choice' ? (
          // Flashcard: the prompt is the front face, the answer flips in on the back.
          <div className="perspective-card h-72 w-full">
            <div className="flip-inner relative h-full w-full" data-flipped={phase !== 'question'}>
              <div className="flip-face absolute inset-0 flex flex-col items-center justify-center gap-6 rounded-xl border-2 border-primary/15 bg-linear-to-b from-card to-primary/5 p-6 text-center shadow-sm">
                <p className="font-display text-3xl font-semibold break-words">{question.prompt}</p>
                <Button size="lg" onClick={() => setPhase('revealed')}>
                  {t('study.reveal')}
                </Button>
              </div>
              <div className="flip-face flip-face-back absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-primary/15 bg-linear-to-b from-card to-primary/5 p-6 text-center shadow-sm">
                <p className="text-xs text-muted-foreground">{question.prompt}</p>
                <p className="text-2xl font-bold text-primary">{question.answer}</p>
                <div className="mt-2 flex gap-2">
                  <Button
                    size="lg"
                    onClick={() => {
                      recordAnswer(true);
                      goNext();
                    }}
                    className="bg-success text-success-foreground hover:bg-success/90"
                  >
                    {t('study.iKnow')}
                  </Button>
                  <Button
                    size="lg"
                    onClick={() => {
                      recordAnswer(false);
                      goNext();
                    }}
                    className="bg-destructive text-white hover:bg-destructive/90"
                  >
                    {t('study.iDontKnow')}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">{t('study.selfAssessed')}</p>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="rounded-xl border-2 border-primary/15 bg-linear-to-b from-card to-primary/5 p-6 text-center shadow-sm">
              <p className="text-3xl font-bold">{question.prompt}</p>
            </div>
            <ul className="mt-4 grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
              {question.options?.map((option, i) => {
                const isChosen = selected === option;
                const showAsCorrect = phase === 'feedback' && option === question.answer;
                const showAsWrong = phase === 'feedback' && isChosen && !showAsCorrect;
                return (
                  <li key={option}>
                    <button
                      type="button"
                      disabled={phase === 'feedback'}
                      onClick={() => {
                        setSelected(option);
                        recordAnswer(isAnswerCorrect(question, option));
                        setPhase('feedback');
                      }}
                      className={cn(
                        'w-full rounded border px-3 py-2 text-sm',
                        showAsCorrect && 'border-success bg-success/10 text-success',
                        showAsWrong && 'border-destructive bg-destructive/10 text-destructive',
                        !showAsCorrect && !showAsWrong && 'hover:bg-accent',
                      )}
                    >
                      {option}
                      <span className="ml-2 text-xs text-muted-foreground/70">{i + 1}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}

        {phase === 'feedback' && (
          <>
            <p role="status" className={cn('mt-4 text-sm font-medium', isCorrect ? 'text-success' : 'text-destructive')}>
              {isCorrect ? t('study.correct') : t('study.incorrect')}
            </p>
            <Button size="lg" className="mt-2" onClick={goNext}>
              {isLast ? t('study.finish') : t('study.next')}
            </Button>
          </>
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
