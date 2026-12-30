import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { authApi } from '../lib/auth';
import { setGuestMode } from '../features/guest/guest-mode';
import { AuthLayout } from '../components/layout/auth-layout';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';

export function LoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent): Promise<void> {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await authApi.login({ email, password });
      void navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout>
      <div className="mx-auto flex w-full max-w-sm flex-col gap-4">
        <h1 className="font-display text-xl font-semibold">{t('auth.loginTitle')}</h1>

      <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="login-email">{t('auth.email')}</Label>
          <Input
            id="login-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="login-password">{t('auth.password')}</Label>
          <Input
            id="login-password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <Button type="submit" size="lg" className="w-full" disabled={submitting}>
          {submitting ? t('auth.submitting') : t('auth.loginAction')}
        </Button>
      </form>

      <p className="text-sm text-muted-foreground">
        {t('auth.noAccount')} <Link to="/register" className="text-primary underline">{t('auth.registerLink')}</Link>
      </p>
      <Button
        variant="outline"
        size="lg"
        onClick={() => {
          setGuestMode(true);
          void navigate('/');
        }}
        className="text-warning hover:bg-warning/10"
      >
        {t('guest.continue')}
      </Button>
      <p className="text-sm">
        <Link to="/" className="text-muted-foreground underline">{t('common.back')}</Link>
      </p>
      </div>
    </AuthLayout>
  );
}
