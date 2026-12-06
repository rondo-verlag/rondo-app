import { mount } from '@vue/test-utils';
import SongSettingsCard from '@/views/SongSettingsCard.vue';
import AppState, { DEFAULT_SCROLL_SPEED, MAX_SCROLL_SPEED, MIN_SCROLL_SPEED } from '@/AppState';

const mountSettings = () => mount(SongSettingsCard, {
  global: { mocks: { $router: { back: vi.fn() } } },
});

describe('SongSettingsCard.vue', () => {
  beforeEach(() => {
    AppState.setScrollSpeed(DEFAULT_SCROLL_SPEED);
  });

  it('shows the current scroll speed in slider and number field', () => {
    AppState.setScrollSpeed(4);
    const wrapper = mountSettings();

    expect((wrapper.get('.speed-slider').element as HTMLInputElement).value).toBe('4');
    expect((wrapper.get('.speed-input').element as HTMLInputElement).value).toBe('4');
  });

  it('limits both inputs to the allowed range', () => {
    const wrapper = mountSettings();

    ['.speed-slider', '.speed-input'].forEach(selector => {
      expect(wrapper.get(selector).attributes('min')).toBe(String(MIN_SCROLL_SPEED));
      expect(wrapper.get(selector).attributes('max')).toBe(String(MAX_SCROLL_SPEED));
    });
  });

  it('updates the scroll speed via the slider', async () => {
    const wrapper = mountSettings();
    await wrapper.get('.speed-slider').setValue('8');

    expect(AppState.scrollSpeed).toBe(8);
    expect((wrapper.get('.speed-input').element as HTMLInputElement).value).toBe('8');
  });

  it('clamps values typed into the number field', async () => {
    const wrapper = mountSettings();
    await wrapper.get('.speed-input').setValue('25');

    expect(AppState.scrollSpeed).toBe(MAX_SCROLL_SPEED);
  });
});
