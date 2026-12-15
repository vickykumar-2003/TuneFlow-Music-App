/**
 * Registers the TuneFlow Service Worker in supported browsers and notifies on updates.
 */
export function registerServiceWorker(onUpdateAvailable) {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  if (window.Capacitor?.isNativePlatform?.()) return;

  // Register only in production or secure localhost origins
  const isLocalhost =
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1';
  if (window.location.protocol !== 'https:' && !isLocalhost) return;

  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register('/sw.js', {
        scope: '/',
      });

      registration.addEventListener('updatefound', () => {
        const newWorker = registration.installing;
        if (!newWorker) return;
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            onUpdateAvailable?.();
          }
        });
      });
    } catch (err) {
      console.warn('[TuneFlow PWA] Service worker registration skipped:', err.message);
    }
  });
}
