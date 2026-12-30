import { useTranslation } from 'react-i18next';
import { Badge } from './ui/badge';
import { cn } from '../lib/utils';

// Color = meaning: NEW is emerald, LEARNING is amber, MASTERED is violet.
const STATUS_CLASS: Record<string, string> = {
  NEW: 'bg-success/10 text-success',
  LEARNING: 'bg-warning/20 text-warning',
  MASTERED: 'bg-info/10 text-info',
};

/** Localized word status badge (NEW / LEARNING / MASTERED). */
export function StatusBadge({ status }: { status: string }) {
  const { t } = useTranslation();
  return (
    <Badge className={cn(STATUS_CLASS[status])}>
      {t(`vocabulary.status.${status}`, { defaultValue: status })}
    </Badge>
  );
}
