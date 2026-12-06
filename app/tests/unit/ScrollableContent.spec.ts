import { mount } from '@vue/test-utils';
import ScrollableContent from '@/views/ScrollableContent.vue';

const scrollTo = async (wrapper: ReturnType<typeof mount>, position: number) => {
  const element = wrapper.get('.scrollable').element as HTMLDivElement;
  element.scrollTop = position;
  await wrapper.get('.scrollable').trigger('scroll');
};

describe('ScrollableContent.vue', () => {
  it('renders its slot content', () => {
    const wrapper = mount(ScrollableContent, { slots: { default: '<p>Liedtext</p>' } });
    expect(wrapper.html()).toContain('<p>Liedtext</p>');
  });

  it('emits onScrollDown when the user scrolls down', async () => {
    const wrapper = mount(ScrollableContent);
    await scrollTo(wrapper, 0);
    await scrollTo(wrapper, 50);

    expect(wrapper.emitted('onScrollDown')).toHaveLength(1);
    expect(wrapper.emitted('onScrollUp')).toBeUndefined();
  });

  it('does not emit onScrollDown for single pixel auto scroll steps', async () => {
    const wrapper = mount(ScrollableContent);
    await scrollTo(wrapper, 10);
    wrapper.vm.$data.lastScrollPosition = 10;
    await scrollTo(wrapper, 11);
    await scrollTo(wrapper, 12);

    expect(wrapper.emitted('onScrollDown')).toHaveLength(1);
  });

  it('does not emit onScrollDown while auto scroll is running', async () => {
    const wrapper = mount(ScrollableContent, { props: { autoScrolling: true } });
    await scrollTo(wrapper, 0);
    await scrollTo(wrapper, 30);
    await scrollTo(wrapper, 80);

    expect(wrapper.emitted('onScrollDown')).toBeUndefined();
  });

  it('still emits onScrollUp while auto scroll is running', async () => {
    const wrapper = mount(ScrollableContent, { props: { autoScrolling: true } });
    await scrollTo(wrapper, 80);
    await scrollTo(wrapper, 20);

    expect(wrapper.emitted('onScrollUp')).toHaveLength(1);
  });

  it('emits onScrollUp when the user scrolls up', async () => {
    const wrapper = mount(ScrollableContent);
    await scrollTo(wrapper, 100);
    await scrollTo(wrapper, 40);

    expect(wrapper.emitted('onScrollUp')).toHaveLength(1);
  });
});
