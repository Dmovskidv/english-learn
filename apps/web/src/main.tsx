import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/index.css';
import './lib/i18n';
import { App } from './app/App';
import { AppProviders } from './app/providers';
import { authApi } from './lib/auth';

// Restore the access token from the refresh cookie before first render,
// so the initial /auth/me call already carries a valid token (when present).
void authApi.restoreSession().finally(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <AppProviders>
        <App />
      </AppProviders>
    </StrictMode>,
  );
});
