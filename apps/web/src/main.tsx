import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/index.css';
import i18n from './lib/i18n';
import { App } from './app/App';
import { AppProviders } from './app/providers';
import { onServerStatus, pingServer, type ServerStatus } from './lib/api';
import { authApi } from './lib/auth';

/**
 * While the boot loader is still in the DOM, reflect the backend wake-up state:
 * the very first request on a cold start (Render free tier) can hang ~60s, so
 * the user needs to know the app is waiting for the server, not broken.
 */
function showBootHint(): void {
  const bootLoader = document.getElementById('boot-loader');
  if (!bootLoader) {
    return;
  }
  bootLoader.classList.add('is-waking');
  const hint = bootLoader.querySelector<HTMLElement>('[data-i18n-boot-hint]');
  if (hint) {
    hint.textContent = i18n.t('server.waking');
  }
}

const unsubscribeBootHint = onServerStatus((status: ServerStatus) => {
  if (status === 'waking') {
    showBootHint();
  }
});

// Start waking the backend immediately, in parallel with the session restore.
pingServer();

void authApi.restoreSession().finally(() => {
  unsubscribeBootHint();
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <AppProviders>
        <App />
      </AppProviders>
    </StrictMode>,
  );
  document.getElementById('boot-loader')?.remove();
});
