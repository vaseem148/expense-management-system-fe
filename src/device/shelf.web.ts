/**
 * Lets the browser keep the app itself (public/sw.js), so that it also opens without a network. Not while developing: there the newest
 * code has to come from the dev server.
 */
export function keepApp(): void {
  if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
  navigator.serviceWorker
    .register('/sw.js')
    .then(() => navigator.serviceWorker.ready)
    .then(({ active }) => {
      const loaded = performance.getEntriesByType('resource').map((entry) => new URL(entry.name));
      const files = loaded.filter(
        (file) => file.origin === location.origin && file.pathname.startsWith('/assets/'),
      );
      active?.postMessage(files.map((file) => file.pathname));
    })
    .catch(() => {
      // Private windows and old browsers have none. The app works the same as long as there is a network.
    });
}
