import { useEffect, useState } from 'react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import MainLayout from './components/layout/MainLayout.jsx';
import AppRoutes from './routes/AppRoutes.jsx';
import { wakeBackend } from './services/backend.service.js';

function BackendStartupNotice() {
  const [status, setStatus] = useState('connecting');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;
    setStatus('connecting');

    wakeBackend()
      .then(() => {
        if (active) setStatus('ready');
      })
      .catch(() => {
        if (active) setStatus('error');
      });

    return () => {
      active = false;
    };
  }, [retryCount]);

  if (status === 'ready') return null;

  return (
    <div
      role={status === 'error' ? 'alert' : 'status'}
      aria-live={status === 'error' ? 'assertive' : 'polite'}
      className="flex items-center justify-center gap-3 border-b border-line bg-surface px-4 py-2 text-center text-sm text-ink-secondary"
    >
      {status === 'connecting' ? (
        <span>Connecting to the conversion service. It may take a moment to start.</span>
      ) : (
        <>
          <span>The conversion service could not be reached.</span>
          <button
            type="button"
            className="font-medium text-brand underline"
            onClick={() => setRetryCount((count) => count + 1)}
          >
            Retry
          </button>
        </>
      )}
    </div>
  );
}

export default function App() {
  return (
    <>
      <BackendStartupNotice />
      <MainLayout>
        <AppRoutes />
      </MainLayout>
      <SpeedInsights />
    </>
  );
}
