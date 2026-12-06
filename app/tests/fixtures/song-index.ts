import ISong from '@/interfaces/ISong';
import ISongindex from '@/interfaces/ISongindex';

// Invented test data only. Never put real (licensed) song data into this repository.
const song = (overrides: Partial<ISong> & Pick<ISong, 'id' | 'title'>): ISong => ({
  pageRondoRed: null,
  pageRondoBlue: null,
  pageRondoGreen: null,
  pageRondo2017: null,
  pageRondo2021: null,
  pageRondo2024: null,
  interpret: '',
  chords: [],
  alternative: false,
  free: true,
  license: '',
  ...overrides,
});

export const freeSong = song({
  id: 1,
  title: 'Testlied am Lagerfeuer',
  interpret: 'Die Testpfadis',
  pageRondoRed: 11,
  pageRondoBlue: 12,
  pageRondoGreen: 13,
  pageRondo2017: 14,
  pageRondo2021: 15,
  pageRondo2024: 16,
  chords: ['Am', 'C', 'G'],
  links: { youtube: 'https://www.youtube.com/watch?v=test' },
});

export const freeAlternative = song({
  id: 2,
  title: 'Lagerfeuer-Alternativtitel',
  interpret: 'Alternativ Interpret',
  alternative: true,
  pageRondo2021: 99,
});

export const paidSong = song({
  id: 3,
  title: 'Kostenpflichtiger Hit',
  interpret: 'Bekannte Band',
  pageRondo2021: 42,
  free: false,
  license: '© Testverlag',
});

export const paidSecondSong = song({
  id: 4,
  title: 'Zweiter Hit',
  interpret: 'Andere Band',
  pageRondoBlue: 77,
  free: false,
});

export const songIndex: ISongindex = {
  list: [freeSong, freeAlternative, paidSong, paidSecondSong],
  slidesFree: [1],
  slidesPaid: [3, 4],
};

export default songIndex;
