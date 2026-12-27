import React from 'react';
import ReactDOM from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import './styles.css';
import { App } from './app/App';
import { ErrorBoundary } from './app/ErrorBoundary';
import { ensureSettings } from './db/db';
import { ensureSeed } from './db/seed';
import { ToastProvider } from './components/ui/Toast';

registerSW({
  immediate: true,
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return;
    // O modo standalone pode ficar aberto por dias: procura atualização de hora em hora.
    setInterval(() => void registration.update(), 60 * 60 * 1000);
  },
});

async function bootstrap() {
  await Promise.all([ensureSeed(), ensureSettings()]);
  const root = document.getElementById('root');
  if (!root) throw new Error('Root element not found');
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <ErrorBoundary>
        <ToastProvider>
          <App />
        </ToastProvider>
      </ErrorBoundary>
    </React.StrictMode>,
  );
}

void bootstrap();
