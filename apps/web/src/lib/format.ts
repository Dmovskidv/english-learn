const LOCALES: Record<string, string> = {
  en: 'en-US',
  ru: 'ru-RU',
};

/**
 * Formats an ISO date string in the active UI language.
 * Rendered in UTC so the shown calendar date always matches the raw ISO date
 * part (the previous `slice(0, 10)` behavior), regardless of the viewer's timezone.
 */
export function formatDate(iso: string, language: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(LOCALES[language] ?? language, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}
