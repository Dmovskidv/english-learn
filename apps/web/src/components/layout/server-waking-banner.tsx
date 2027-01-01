import { useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { getServerStatus, onServerStatus } from '../../lib/api';

function subscribe(callback: () => void): () => void {
  return onServerStatus(callback);
}

/**
 * Fixed banner shown while an API request is hanging because the backend
 * (Render free tier) is waking up from a cold start.
 */
export function ServerWakingBanner() {
  const { t } = useTranslation();
  const status = useSyncExternalStore(subscribe, getServerStatus);

  if (status !== 'waking') {
    return null;
  }

  return (
    <div
      role="status"
      className="fixed inset-x-0 bottom-0 z-50 flex items-center justify-center gap-3 border-t bg-background/95 px-4 py-3 text-sm text-muted-foreground shadow-sm backdrop-blur"
    >
      <span
        aria-hidden="true"
        className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent"
      />
      <span>{t('server.waking')}</span>
    </div>
  );
}
