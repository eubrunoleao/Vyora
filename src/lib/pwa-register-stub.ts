/**
 * Stub used by the single-file build (no service worker can exist when the
 * app is opened from the filesystem). The real PWA build uses the virtual
 * module provided by vite-plugin-pwa.
 */
export function registerSW(_options?: { immediate?: boolean }): (reloadPage?: boolean) => Promise<void> {
  return async () => undefined;
}
