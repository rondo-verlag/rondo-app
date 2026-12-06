import { Preferences } from '@capacitor/preferences';
import { flushPromises } from '@vue/test-utils';

const loadAppState = async () => {
  vi.resetModules();
  const module = await import('@/AppState');
  await flushPromises();
  return module;
};

describe('AppState', () => {
  beforeEach(async () => {
    await Preferences.clear();
    vi.mocked(Preferences.set).mockClear();
  });

  describe('purchase state', () => {
    it('defaults to the free version', async () => {
      const { default: state } = await loadAppState();
      expect(state.hasBought).toBe(false);
    });

    it('restores a purchase from persistent storage', async () => {
      await Preferences.set({ key: 'hasBought', value: 'true' });
      const { default: state } = await loadAppState();
      expect(state.hasBought).toBe(true);
    });

    it('stores the purchase state persistently', async () => {
      const { default: state } = await loadAppState();

      state.setHasBought(true);
      expect(state.hasBought).toBe(true);
      expect(Preferences.set).toHaveBeenLastCalledWith({ key: 'hasBought', value: 'true' });

      state.setHasBought(false);
      expect(state.hasBought).toBe(false);
      expect(Preferences.set).toHaveBeenLastCalledWith({ key: 'hasBought', value: 'false' });
    });
  });

  describe('scroll speed', () => {
    it('defaults to the default scroll speed', async () => {
      const { default: state, DEFAULT_SCROLL_SPEED } = await loadAppState();
      expect(state.scrollSpeed).toBe(DEFAULT_SCROLL_SPEED);
    });

    it('restores the scroll speed from persistent storage', async () => {
      await Preferences.set({ key: 'scrollSpeed', value: '7' });
      const { default: state } = await loadAppState();
      expect(state.scrollSpeed).toBe(7);
    });

    it('clamps an out of range stored scroll speed', async () => {
      await Preferences.set({ key: 'scrollSpeed', value: '42' });
      const { default: state, MAX_SCROLL_SPEED } = await loadAppState();
      expect(state.scrollSpeed).toBe(MAX_SCROLL_SPEED);
    });

    it('ignores an invalid stored scroll speed', async () => {
      await Preferences.set({ key: 'scrollSpeed', value: 'schnell' });
      const { default: state, DEFAULT_SCROLL_SPEED } = await loadAppState();
      expect(state.scrollSpeed).toBe(DEFAULT_SCROLL_SPEED);
    });

    it('clamps and stores a new scroll speed', async () => {
      const { default: state, MIN_SCROLL_SPEED, MAX_SCROLL_SPEED } = await loadAppState();

      state.setScrollSpeed(3);
      expect(state.scrollSpeed).toBe(3);
      expect(Preferences.set).toHaveBeenLastCalledWith({ key: 'scrollSpeed', value: '3' });

      state.setScrollSpeed(0);
      expect(state.scrollSpeed).toBe(MIN_SCROLL_SPEED);

      state.setScrollSpeed(99);
      expect(state.scrollSpeed).toBe(MAX_SCROLL_SPEED);
      expect(Preferences.set).toHaveBeenLastCalledWith({ key: 'scrollSpeed', value: String(MAX_SCROLL_SPEED) });
    });
  });

  it('adds purchase logs with a timestamp', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const { default: state } = await loadAppState();

    state.addPurchaseLog('Store Initialized');

    expect(state.purchaseLogs).toHaveLength(1);
    expect(state.purchaseLogs[0]).toMatch(/^\[\d{2}:\d{2}:\d{2}\] Store Initialized$/);
  });
});
