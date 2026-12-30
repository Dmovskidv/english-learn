import { Link, useRouteError, isRouteErrorResponse } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from '../ui/button';

/** Fallback UI for unexpected route rendering errors (react-router errorElement). */
export function RouteErrorBoundary() {
  const { t } = useTranslation();
  const error = useRouteError();
  const message = isRouteErrorResponse(error) ? `${error.status} ${error.statusText}` : undefined;

  return (
    <main className="mx-auto flex max-w-2xl flex-col items-center gap-4 px-4 py-16 text-center">
      <h1 className="text-2xl font-bold">{t('notFound.errorTitle')}</h1>
      <p className="text-muted-foreground">{message ?? t('notFound.errorText')}</p>
      <Button asChild size="lg">
        <Link to="/">{t('notFound.backHome')}</Link>
      </Button>
    </main>
  );
}
