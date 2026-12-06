import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import SongList from '@/views/SongList.vue';
import AppState from '@/AppState';
import { freeAlternative, freeSong, paidSecondSong, paidSong, songIndex } from '../fixtures/song-index';

vi.mock('@/services/songdata', async () => {
  const fixture = await import('../fixtures/song-index');
  return { default: fixture.songIndex };
});

enableAutoUnmount(afterEach);

const routerPush = vi.fn();

const mountSonglist = () => mount(SongList, {
  attachTo: document.body,
  global: {
    mocks: { $router: { push: routerPush } },
  },
});

const titlesIn = (wrapper: ReturnType<typeof mountSonglist>, selector: string) =>
  wrapper.findAll(`${selector} .stub-IonItem`).map(item => item.text());

describe('SongList.vue', () => {
  beforeEach(async () => {
    routerPush.mockClear();
    AppState.hasBought = false;
    await flushPromises();
  });

  describe('free version', () => {
    it('lists free songs and shows paid songs as part of the full version', () => {
      const wrapper = mountSonglist();
      const lists = wrapper.findAll('.rondo-list');

      expect(lists).toHaveLength(2);
      expect(lists[0].findAll('.stub-IonItem').map(item => item.text()))
        .toEqual([freeSong.title, freeAlternative.title]);
      expect(lists[1].classes()).toContain('rondo-list--not-available');
      expect(lists[1].text()).toContain('Vollversion');
      expect(lists[1].findAll('.stub-IonItem').map(item => item.text()))
        .toEqual([paidSong.title, paidSecondSong.title]);
    });

    it('opens a free song on click', async () => {
      const wrapper = mountSonglist();
      await wrapper.get('.rondo-list .stub-IonItem').trigger('click');

      expect(routerPush).toHaveBeenCalledWith('/song/' + freeSong.id);
    });

    it('does not open paid songs', async () => {
      const wrapper = mountSonglist();
      await wrapper.get('.rondo-list--not-available .stub-IonItem').trigger('click');

      expect(routerPush).not.toHaveBeenCalled();
    });

    it('opens the about page when tapping the full version header', async () => {
      const wrapper = mountSonglist();
      await wrapper.get('.rondo-list--not-available .stub-IonListHeader').trigger('click');

      expect(routerPush).toHaveBeenCalledWith('/about');
    });

    it('hides the full version list if no paid song matches the search', async () => {
      const wrapper = mountSonglist();
      await wrapper.get('#song-search-input').setValue('Testlied');

      expect(wrapper.find('.rondo-list--not-available').exists()).toBe(false);
      expect(titlesIn(wrapper, '.rondo-list')).toEqual([freeSong.title]);
    });
  });

  describe('full version', () => {
    beforeEach(() => {
      AppState.hasBought = true;
    });

    it('lists all songs in one list', () => {
      const wrapper = mountSonglist();
      const lists = wrapper.findAll('.rondo-list');

      expect(lists).toHaveLength(1);
      expect(titlesIn(wrapper, '.rondo-list')).toEqual(songIndex.list.map(song => song.title));
    });

    it('opens paid songs on click', async () => {
      const wrapper = mountSonglist();
      await wrapper.findAll('.rondo-list .stub-IonItem')[2].trigger('click');

      expect(routerPush).toHaveBeenCalledWith('/song/' + paidSong.id);
    });

    it('marks alternative titles', () => {
      const wrapper = mountSonglist();
      const items = wrapper.findAll('.rondo-list .stub-IonItem');

      expect(items[0].find('.main-title').exists()).toBe(true);
      expect(items[1].find('.alt-title').exists()).toBe(true);
      expect(items[1].find('.main-title').exists()).toBe(false);
    });
  });

  describe('search', () => {
    beforeEach(() => {
      AppState.hasBought = true;
    });

    it('filters by title, interpret and page number', async () => {
      const wrapper = mountSonglist();
      const input = wrapper.get('#song-search-input');

      await input.setValue('hit');
      expect(titlesIn(wrapper, '.rondo-list')).toEqual([paidSong.title, paidSecondSong.title]);

      await input.setValue('andere band');
      expect(titlesIn(wrapper, '.rondo-list')).toEqual([paidSecondSong.title]);

      await input.setValue('42');
      expect(titlesIn(wrapper, '.rondo-list')).toEqual([paidSong.title]);
    });

    it('shows the clear button only while searching and clears the query', async () => {
      vi.useFakeTimers();
      const wrapper = mountSonglist();
      const input = wrapper.get('#song-search-input');

      expect(wrapper.find('.clear-search').exists()).toBe(false);

      await input.setValue('hit');
      await wrapper.get('.clear-search').trigger('click');

      expect((input.element as HTMLInputElement).value).toBe('');
      expect(wrapper.find('.clear-search').exists()).toBe(false);
      expect(titlesIn(wrapper, '.rondo-list')).toHaveLength(songIndex.list.length);

      vi.runAllTimers();
      expect(document.activeElement).toBe(input.element);
      vi.useRealTimers();
    });
  });

  it('opens the menu via the logo', async () => {
    const wrapper = mountSonglist();
    await wrapper.get('.about-icon').trigger('click');

    expect(routerPush).toHaveBeenCalledWith('/menu');
  });
});
