import { mount } from '@vue/test-utils';
import BrowserLink from '@/views/BrowserLink.vue';

describe('BrowserLink.vue', () => {
  it('renders a link that opens in a new window', () => {
    const wrapper = mount(BrowserLink, {
      props: { url: 'https://www.rondo-verlag.ch/' },
      slots: { default: 'rondo-verlag.ch' },
    });

    const link = wrapper.get('a');
    expect(link.attributes('href')).toBe('https://www.rondo-verlag.ch/');
    expect(link.attributes('target')).toBe('_blank');
    expect(link.text()).toBe('rondo-verlag.ch');
  });
});
