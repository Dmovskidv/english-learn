import { useTranslation } from 'react-i18next';
import { MoonIcon, SunIcon } from 'lucide-react';
import { useTheme } from '../hooks/use-theme';
import type { Theme } from '../hooks/use-theme';
import { cn } from '../lib/utils';

const ICONS: Record<Theme, typeof SunIcon> = {
  light: SunIcon,
  dark: MoonIcon,
};

export function ThemeSwitcher({ className }: { className?: string }) {
  const { t } = useTranslation();
  const { theme, changeTheme, themes } = useTheme();

  return (
    <div role="group" aria-label={t('theme.label')} className={cn('flex items-center gap-1', className)}>
      {themes.map((option) => {
        const Icon = ICONS[option];
        return (
          <button
            key={option}
            type="button"
            aria-pressed={theme === option}
            onClick={() => changeTheme(option)}
            className={cn(
              'grid size-7 place-items-center rounded',
              theme === option ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent',
            )}
          >
            <Icon className="size-4" aria-hidden />
            <span className="sr-only">{t(`theme.${option}`)}</span>
          </button>
        );
      })}
    </div>
  );
}
