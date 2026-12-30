import { useTranslation } from 'react-i18next';

/** Amber "Demo" badge shown in Guest mode. */
export function DemoBadge() {
  const { t } = useTranslation();
  return (
    <span className="rounded bg-warning/25 px-2 py-0.5 text-xs font-semibold uppercase text-warning">
      {t('common.demoBadge')}
    </span>
  );
}
