import { getChordSound } from '@/services/transpose.service';

const CHORD_FILE = /^mp3-chords\/(.+)\.mp3$/;

/** Plays the sound of a single chord */
class ChordService {
  private audio: HTMLAudioElement | null = null;
  // Chords with a sound and a diagram
  private readonly names = __SONGDATA_FILES__.map((file) => CHORD_FILE.exec(file)?.[1]).filter((name) => name !== undefined);

  /** Our chord with this name or with the same sound, e.g. Db for Cis */
  public find(chord: string): string | undefined {
    if (this.names.includes(chord)) {
      return chord;
    }
    const sound = getChordSound(chord);
    return sound === null ? undefined : this.names.find((name) => getChordSound(name) === sound);
  }

  public play(chord: string) {
    this.stop();
    this.audio = new Audio('assets/songdata/mp3-chords/' + chord + '.mp3');
    this.audio.play();
  }

  public stop() {
    this.audio?.pause();
    this.audio = null;
  }
}

export default new ChordService();
