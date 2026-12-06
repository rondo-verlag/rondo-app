import { vi } from 'vitest';

// Native Capacitor plugins are not available in jsdom, replace them with simple fakes.
vi.mock('@capacitor/app', () => ({
  App: {
    addListener: vi.fn(() => Promise.resolve({ remove: vi.fn() })),
    removeAllListeners: vi.fn(() => Promise.resolve()),
  },
}));

vi.mock('@capacitor/preferences', () => {
  const store = new Map<string, string>();
  return {
    Preferences: {
      get: vi.fn(({ key }: { key: string }) => Promise.resolve({ value: store.has(key) ? store.get(key) : null })),
      set: vi.fn(({ key, value }: { key: string; value: string }) => {
        store.set(key, value);
        return Promise.resolve();
      }),
      clear: vi.fn(() => {
        store.clear();
        return Promise.resolve();
      }),
    },
  };
});

// Ionic's web components cannot be loaded in jsdom, use simple slot components instead.
vi.mock('@ionic/vue', async () => {
  const { ionicStubs } = await import('./stubs');
  return {
    ...ionicStubs,
    isPlatform: vi.fn(() => false),
    useBackButton: vi.fn(),
  };
});
