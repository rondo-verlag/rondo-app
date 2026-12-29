import MidiPlayer from 'midi-player-js';
import { Soundfont } from 'smplr';

const GM_INSTRUMENT_NAMES: Record<number, string> = {
  0: 'acoustic_grand_piano',
  1: 'bright_acoustic_piano',
  25: 'acoustic_guitar_nylon',
};

// The bundled samples are very quiet. This brings the songs to the loudness of the chord sounds.
const INSTRUMENT_GAIN = 40;

class MidiService {
  private audioContext: AudioContext | null = null;
  private output: AudioNode | null = null;
  private player: InstanceType<typeof MidiPlayer.Player> | null = null;
  private instruments: Record<number, Soundfont> = {};
  private channelPrograms: Record<number, number> = {};
  private activeNotes: Record<string, () => void> = {};
  private playRequest = 0;

  async play(midiUrl: string, onEnd: () => void): Promise<void> {
    this.stop();
    const request = this.playRequest;

    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.output = this.createOutput(this.audioContext);
    }
    if (this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }

    const response = await fetch(midiUrl);
    const arrayBuffer = await response.arrayBuffer();

    const player = new MidiPlayer.Player((event: any) => {
      this.handleEvent(event);
    });
    player.on('endOfFile', onEnd);
    player.loadArrayBuffer(arrayBuffer);

    await this.loadInstruments(this.audioContext, this.getUsedPrograms(player));

    // Stopped or started again while loading
    if (request !== this.playRequest) return;

    this.channelPrograms = {};
    this.activeNotes = {};
    this.player = player;
    this.player.play();
  }

  /** Limits the volume when many notes play at once, which would be distorted otherwise */
  private createOutput(audioContext: AudioContext): AudioNode {
    const limiter = audioContext.createDynamicsCompressor();
    limiter.threshold.value = -12;
    limiter.knee.value = 6;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.25;
    limiter.connect(audioContext.destination);
    return limiter;
  }

  /** Programs that play at least one note, replaced by the piano if we have no instrument for them */
  private getUsedPrograms(player: InstanceType<typeof MidiPlayer.Player>): Set<number> {
    const events = (player.getEvents() as any[]).flat().sort((a, b) => a.tick - b.tick);
    const channelPrograms: Record<number, number> = {};
    const programs = new Set<number>();
    for (const event of events) {
      if (event.name === 'Program Change') {
        channelPrograms[event.channel] = event.value;
      } else if (event.name === 'Note on' && event.velocity > 0) {
        const program = channelPrograms[event.channel] ?? 0;
        programs.add(program in GM_INSTRUMENT_NAMES ? program : 0);
      }
    }
    return programs;
  }

  private async loadInstruments(audioContext: AudioContext, programs: Set<number>): Promise<void> {
    await Promise.all([...programs].map(async (program) => {
      // Bundled with the app, so that playback works without internet connection
      const instrument = this.instruments[program] ??= Soundfont(audioContext, {
        instrumentUrl: `/assets/soundfonts/${GM_INSTRUMENT_NAMES[program]}-mp3.js`,
        extraGain: INSTRUMENT_GAIN,
        destination: this.output!,
      });
      try {
        await instrument.ready;
      } catch (e) {
        // Load again on the next attempt
        delete this.instruments[program];
        throw e;
      }
    }));
  }

  stop(): void {
    this.playRequest++;
    if (this.player !== null) {
      this.player.stop();
      this.player = null;
    }
    Object.values(this.instruments).forEach((instrument) => {
      try { instrument.stop(); } catch { /* ignore */ }
    });
    this.activeNotes = {};
  }

  private handleEvent(event: any): void {
    if (!this.audioContext) return;
    const prog = this.channelPrograms[event.channel] ?? 0;
    const instrument = this.instruments[prog] ?? this.instruments[0] ?? Object.values(this.instruments)[0];
    if (!instrument) return;

    if (event.name === 'Note on' && event.velocity > 0) {
      const key = `${event.channel}-${event.noteNumber}`;
      if (this.activeNotes[key]) this.activeNotes[key]();
      this.activeNotes[key] = instrument.start({
        note: event.noteNumber,
        time: this.audioContext.currentTime,
        velocity: event.velocity,
      });
    } else if (event.name === 'Note off' || (event.name === 'Note on' && event.velocity === 0)) {
      const key = `${event.channel}-${event.noteNumber}`;
      if (this.activeNotes[key]) {
        this.activeNotes[key]();
        delete this.activeNotes[key];
      }
    } else if (event.name === 'Program Change') {
      this.channelPrograms[event.channel] = event.value;
    }
  }
}

export default new MidiService();
