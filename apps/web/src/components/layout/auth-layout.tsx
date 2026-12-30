import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

// Decorative English words shown on the colored brand panel — the app
// is about learning words, so the panel speaks in words.
const PANEL_WORDS = ['vocabulary', 'streak', 'fluent', 'journey', 'practice'] as const;

/**
 * Split layout for the auth pages: a colored brand panel with decorative
 * words on large screens, the form column next to it.
 */
export function AuthLayout({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <main className="mx-auto flex min-h-screen max-w-6xl items-stretch px-4 py-8 sm:px-6">
      <aside className="relative mr-8 hidden w-1/2 flex-col justify-between overflow-hidden rounded-2xl bg-linear-to-br from-primary to-[oklch(0.32_0.17_275)] p-10 text-primary-foreground lg:flex">
        <span aria-hidden className="word-watermark word-watermark-inverse absolute -bottom-10 left-0 text-8xl">
          words
        </span>

        <Link to="/" className="relative flex items-center gap-3">
          <span
            aria-hidden
            className="grid size-10 place-items-center rounded-xl bg-white/15 text-sm font-bold backdrop-blur"
          >
            En
          </span>
          <span className="font-display text-base font-semibold">{t('app.title')}</span>
        </Link>

        <div className="relative">
          <p className="max-w-sm text-lg font-medium leading-snug">{t('app.subtitle')}</p>
          <ul className="mt-5 flex flex-wrap gap-2 text-xs">
            {PANEL_WORDS.map((word) => (
              <li
                key={word}
                className="rounded-full border border-white/25 bg-white/10 px-3 py-1 backdrop-blur-sm"
              >
                {word}
              </li>
            ))}
          </ul>
        </div>
      </aside>

      <div className="flex w-full flex-col justify-center lg:w-1/2">{children}</div>
    </main>
  );
}
