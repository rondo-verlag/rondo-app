import { getPianoNotes, getUkuleleFrets, UKULELE_STRINGS } from '@/services/chord-notes';
import { Instrument } from '@/services/instrument.service';
import midiService from '@/services/midi.service';

/** Plays the sound of a single chord */
class ChordService {
  private audio: HTMLAudioElement | null = null;

  /** Loads the sounds of the instrument in advance */
  public prepare(instrument: Instrument) {
    // The guitar has a small file for every chord
    if (instrument !== 'guitar') {
      midiService.preload(instrument).catch((e) => console.error('Failed to load instrument', e));
    }
  }

  public play(chord: string, instrument: Instrument) {
    this.stop();
    if (instrument === 'guitar') {
      this.audio = new Audio('assets/songdata/mp3-chords/' + chord + '.mp3');
      this.audio.play();
      return;
    }

    const notes = instrument === 'piano'
      ? getPianoNotes(chord)
      : getUkuleleFrets(chord)?.map((fret, string) => UKULELE_STRINGS[string] + fret);
    if (notes) {
      midiService.playChord(notes, instrument).catch((e) => console.error('Failed to play chord', e));
    }
  }

  public stop() {
    this.audio?.pause();
    this.audio = null;
    midiService.stopChord();
  }
}

export default new ChordService();
