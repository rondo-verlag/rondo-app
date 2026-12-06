import { mount } from '@vue/test-utils';
import MenuList from '@/views/MenuList.vue';

const routerPush = vi.fn();
const routerBack = vi.fn();

const mountMenu = (appVersion = '2026.1.0') => mount(MenuList, {
  global: {
    provide: { appVersion },
    mocks: { $router: { push: routerPush, back: routerBack } },
  },
});

describe('MenuList.vue', () => {
  beforeEach(() => {
    routerPush.mockClear();
    routerBack.mockClear();
  });

  it.each([
    ['Vollversion freischalten', '/payment'],
    ['Songeinstellungen', '/song-settings'],
    ['Über das Rondo', '/about'],
  ])('opens "%s"', async (label, path) => {
    const wrapper = mountMenu();
    const item = wrapper.findAll('.menu-item').find(entry => entry.text().includes(label));

    expect(item).toBeDefined();
    await item!.trigger('click');
    expect(routerPush).toHaveBeenCalledWith(path);
  });

  it('shows the app version', () => {
    expect(mountMenu('2026.1.0').get('.version').text()).toBe('APP Version 2026.1.0');
  });

  it('navigates back', async () => {
    const wrapper = mountMenu();
    await wrapper.get('.rondo-back-button').trigger('click');
    expect(routerBack).toHaveBeenCalled();
  });
});
