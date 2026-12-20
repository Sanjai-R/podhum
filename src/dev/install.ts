/**
 * Lets `npm run preview:ui` render extension pages in a normal browser tab.
 * Inside the real extension (chrome.runtime.id exists) and in production builds, it does nothing,
 * and the mock is never bundled.
 */
export async function installDevMockIfNeeded(): Promise<void> {
  if (!import.meta.env.DEV) return;
  if (globalThis.chrome?.runtime?.id) return;
  const { createChromeMock } = await import('./chrome-mock');
  Object.defineProperty(globalThis, 'chrome', {
    value: createChromeMock(),
    configurable: true,
    writable: true,
  });
}
