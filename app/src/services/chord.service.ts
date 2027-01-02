/** Plays the sound of a single chord */
class ChordService {
  private audio: HTMLAudioElement | null = null;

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
