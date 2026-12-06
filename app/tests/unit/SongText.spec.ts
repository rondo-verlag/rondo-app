import { flushPromises, mount } from '@vue/test-utils';
import SongText from '@/views/SongText.vue';
import { freeAlternative, freeSong, paidSong } from '../fixtures/song-index';
import ISong from '@/interfaces/ISong';

const mountSongtext = (song: ISong) => mount(SongText, {
  props: { song },
  global: { provide: { appVersion: '9.9.9' } },
});

describe('SongText.vue', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockResolvedValue({ text: () => Promise.resolve('<div class="paragraph">La la la</div>') });
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows title and image of the song', () => {
    const wrapper = mountSongtext(freeSong);
    expect(wrapper.get('.song-title').text()).toBe(freeSong.title);
    expect(wrapper.get('img.song-image').attributes('src')).toBe('/assets/songdata/songs/images/1.gif');
  });

  it('loads and renders the song html', async () => {
    const wrapper = mountSongtext(freeSong);
    await flushPromises();

    expect(fetchMock).toHaveBeenCalledWith('/assets/songdata/songs/html/1.html');
    expect(wrapper.get('.song-html').html()).toContain('<div class="paragraph">La la la</div>');
  });

  it('lists the page numbers from newest to oldest edition', () => {
    const wrapper = mountSongtext(freeSong);
    const pages = wrapper.findAll('.page-numbers span span');

    expect(pages.map(page => [page.classes()[0], page.text()])).toEqual([
      ['rondo-pink', '16'],
      ['rondo-yellow', '15'],
      ['rondo-orange', '14'],
      ['rondo-green', '13'],
      ['rondo-blue', '12'],
      ['rondo-red', '11'],
    ]);
  });

  it('only lists existing page numbers', () => {
    const wrapper = mountSongtext(paidSong);
    const pages = wrapper.findAll('.page-numbers span span');

    expect(pages).toHaveLength(1);
    expect(pages[0].classes()).toContain('rondo-yellow');
    expect(pages[0].text()).toBe('42');
  });

  it('shows the license only if there is one', () => {
    expect(mountSongtext(paidSong).get('.copyright').text()).toBe('© Testverlag');
    expect(mountSongtext(freeAlternative).find('.copyright').exists()).toBe(false);
  });

  it('links to an error report mail with song title and app version', () => {
    const href = mountSongtext(freeSong).get('.report-error-link a').attributes('href');

    expect(href).toBe(
      'mailto:app@rondo-verlag.ch?subject=Feedback zum Lied '
      + encodeURIComponent(freeSong.title) + ' (Rondo App 9.9.9)'
    );
  });
});
