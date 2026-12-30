import { useTranslation } from 'react-i18next';
import { useLanguage } from '../hooks/use-language';
import { cn } from '../lib/utils';

export function LanguageSwitcher({ className }: { className?: string }) {
  const { t } = useTranslation();
  const { language, changeLanguage, languages } = useLanguage();

  return (
    <div role="group" aria-label={t('language.label')} className={cn('flex items-center gap-1', className)}>
      {languages.map((lang) => (
        <button
          key={lang}
          type="button"
          aria-pressed={language === lang}
          onClick={() => changeLanguage(lang)}
          className={cn(
            'rounded px-2 py-1 text-xs font-medium uppercase',
            language === lang ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent',
          )}
        >
          {lang}
        </button>
      ))}
    </div>
  );
}
