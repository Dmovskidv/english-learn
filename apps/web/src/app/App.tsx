import { useEffect } from 'react';
import { RouterProvider } from 'react-router-dom';
import { router } from '../routes/router';
import { pingServer } from '../lib/api';
import { ServerWakingBanner } from '../components/layout/server-waking-banner';

export function App() {
  useEffect(() => {
    pingServer();
  }, []);

  return (
    <>
      <RouterProvider router={router} />
      <ServerWakingBanner />
    </>
  );
}
