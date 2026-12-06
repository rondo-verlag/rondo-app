import songFilter from '@/utils/songFilter';
import { freeAlternative, freeSong, paidSecondSong, paidSong } from '../fixtures/song-index';

describe('songFilter', () => {
  it('matches every song for an empty query', () => {
    [freeSong, freeAlternative, paidSong].forEach(song => {
      expect(songFilter(song, '')).toBe(true);
    });
  });

  it('matches the title case-insensitively', () => {
    expect(songFilter(freeSong, 'lagerfeuer')).toBe(true);
    expect(songFilter(freeSong, 'TESTLIED')).toBe(true);
    expect(songFilter(freeAlternative, 'alternativtitel')).toBe(true);
  });

  it('matches the interpret of main songs only', () => {
    expect(songFilter(freeSong, 'testpfadis')).toBe(true);
    expect(songFilter(freeAlternative, 'Alternativ Interpret')).toBe(false);
  });

  it.each([
    ['Rondo rot', 11],
    ['Rondo blau', 12],
    ['Rondo grün', 13],
    ['Rondo 2017', 14],
    ['Rondo 2021', 15],
  ])('matches the page number of %s', (_edition, page) => {
    expect(songFilter(freeSong, String(page))).toBe(true);
  });

  it('matches page numbers of other songs as well', () => {
    expect(songFilter(paidSong, '42')).toBe(true);
    expect(songFilter(paidSecondSong, '77')).toBe(true);
    expect(songFilter(paidSong, '77')).toBe(false);
  });

  it('does not match page numbers of alternative titles', () => {
    expect(songFilter(freeAlternative, '99')).toBe(false);
  });

  it('returns false if nothing matches', () => {
    expect(songFilter(freeSong, 'gibt es nicht')).toBe(false);
    expect(songFilter(freeSong, '500')).toBe(false);
  });
});
