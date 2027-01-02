import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);

if (
  'serviceWorker' in navigator &&
  (import.meta.env.PROD ||
    window.location.protocol === 'https:' ||
    window.location.hostname === 'localhost')
) {
  let hasReloadedForUpdate = false;
  const hadController = Boolean(navigator.serviceWorker.controller);

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // Only reload once when an existing SW is replaced by a newer version
    if (!hadController || hasReloadedForUpdate) return;
    hasReloadedForUpdate = true;
    window.location.reload();
  });

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js', { updateViaCache: 'none' })
      .then((registration) => {
        const checkForUpdates = () => {
          registration.update().catch(() => {
            // Ignore update check errors silently
          });
        };

        // Check immediately and periodically (every 5 minutes)
        checkForUpdates();
        setInterval(checkForUpdates, 5 * 60 * 1000);

        // Check whenever the user returns to the app/tab
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            checkForUpdates();
          }
        });
      })
      .catch(() => {
        // Ignore registration failure silently
      });
  });
}
