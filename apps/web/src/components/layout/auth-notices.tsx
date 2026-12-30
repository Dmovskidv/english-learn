import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { setGuestMode } from '../../features/guest/guest-mode';
import { Button } from '../ui/button';

/** Shown to signed-out visitors on protected pages. */
export function SignedOutNotice() {
  const { t } = useTranslation();
  return (
    <section className="rounded-lg border bg-card p-6 text-center">
      <p className="text-muted-foreground">{t('auth.notSignedIn')}</p>
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        <Button asChild size="lg">
          <Link to="/login">{t('auth.loginAction')}</Link>
        </Button>
        <Button asChild variant="outline" size="lg">
          <Link to="/register">{t('auth.registerAction')}</Link>
        </Button>
        <Button variant="outline" size="lg" onClick={() => setGuestMode(true)} className="text-warning hover:bg-warning/10">
          {t('guest.continue')}
        </Button>
      </div>
    </section>
  );
}

/** Small inline "register to save progress" call to action for Guest mode. */
export function GuestRegisterCta() {
  const { t } = useTranslation();
  return (
    <p className="mt-2 text-sm">
      <Link to="/register" className="text-primary underline">
        {t('guest.ctaRegister')}
      </Link>{' '}
      — {t('guest.bannerShort')}
    </p>
  );
}
