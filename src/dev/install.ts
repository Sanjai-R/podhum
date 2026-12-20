/**
 * Lets `npm run preview:ui` render extension pages in a normal browser tab.
 * Inside the real extension (chrome.runtime.id exists) and in production builds, it does nothing,
 * and the mock is never bundled.
 */
export async function installDevMockIfNeeded(): Promise<void> {
  if (!import.meta.env.DEV) return;
  if (globalThis.chrome?.runtime?.id) return;
  const { createChromeMock } = await import('./chrome-mock');
  const mock = createChromeMock();
  try {
    Object.defineProperty(globalThis, 'chrome', {
      value: mock,
      configurable: true,
      writable: true,
    });
  } catch {
    // Some Chrome builds define a non-configurable `window.chrome`; patch its members instead.
    for (const [key, value] of Object.entries(mock)) {
      Object.defineProperty(globalThis.chrome, key, { value, configurable: true, writable: true });
    }
  }
}
