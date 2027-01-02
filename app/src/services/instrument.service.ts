import { reactive } from 'vue';
import { Preferences } from '@capacitor/preferences';

const INSTRUMENTS = ['guitar', 'piano', 'ukulele'] as const;
export type Instrument = typeof INSTRUMENTS[number];
/** "original" are the instruments from the MIDI file */
export type SongInstrument = Instrument | 'original';

export const INSTRUMENT_NAMES: Record<SongInstrument, string> = {
  original: 'Original',
  guitar: 'Gitarre',
  piano: 'Klavier',
  ukulele: 'Ukulele',
};

const CHORD_KEY = 'chordInstrument';
const SONG_KEY = 'songInstrument';

/** Remembers the instruments for the chord diagrams and for playing the songs */
class InstrumentService {
  public readonly state = reactive({
    chords: 'guitar' as Instrument,
    song: 'original' as SongInstrument,
  });

  constructor() {
    const find = (value: string | null) => INSTRUMENTS.find((instrument) => instrument === value);
    Preferences.get({ key: CHORD_KEY }).then(({ value }) => {
      this.state.chords = find(value) ?? 'guitar';
    });
    Preferences.get({ key: SONG_KEY }).then(({ value }) => {
      this.state.song = find(value) ?? 'original';
    });
  }

  public setChordInstrument(instrument: Instrument) {
    this.state.chords = instrument;
    Preferences.set({ key: CHORD_KEY, value: instrument });
  }

  public setSongInstrument(instrument: SongInstrument) {
    this.state.song = instrument;
    Preferences.set({ key: SONG_KEY, value: instrument });
  }
}

export default new InstrumentService();
