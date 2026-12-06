import { mount } from '@vue/test-utils';
import AboutCard from '@/views/AboutCard.vue';

const mountAbout = () => mount(AboutCard, {
  global: {
    provide: { appVersion: '2026.1.0' },
    mocks: { $router: { back: vi.fn() } },
  },
});

describe('AboutCard.vue', () => {
  it('shows the app version', () => {
    expect(mountAbout().text()).toContain('APP Version 2026.1.0');
  });

  it('opens all external links in a new window', () => {
    const links = mountAbout().findAll('a');

    expect(links.length).toBeGreaterThan(0);
    links.forEach(link => expect(link.attributes('target')).toBe('_blank'));
    expect(links.map(link => link.attributes('href'))).toContain('https://www.rondo-verlag.ch/');
  });

  it('links to the feedback mail with the app version', () => {
    const mail = mountAbout().findAll('a').find(link => link.text() === 'app@rondo-verlag.ch');

    expect(mail!.attributes('href')).toBe('mailto:app@rondo-verlag.ch?subject=Rondo App 2026.1.0 Feedback');
  });
});
