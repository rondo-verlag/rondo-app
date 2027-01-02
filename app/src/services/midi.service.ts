import MidiPlayer from 'midi-player-js';
import { Soundfont } from 'smplr';
import InstrumentService, { Instrument, SongInstrument } from '@/services/instrument.service';

const GM_INSTRUMENT_NAMES: Record<number, string> = {
  0: 'acoustic_grand_piano',
  1: 'bright_acoustic_piano',
  25: 'acoustic_guitar_nylon',
};

interface Sound {
  program: number;
  // Deeper notes are played one or more octaves higher
  lowestNote?: number;
  // Longest time a note sounds, in seconds
  maxDuration?: number;
}

const SOUNDS: Record<Instrument, Sound> = {
  guitar: { program: 25 },
  piano: { program: 0 },
  // We have no recording of a ukulele. Short, high notes of the nylon guitar come close.
  ukulele: { program: 25, lowestNote: 60, maxDuration: 1.2 },
};

// The bundled samples are very quiet. This brings the songs to the loudness of the chord sounds.
const INSTRUMENT_GAIN = 40;

// In seconds
const CHORD_DURATION = 2.5;

class MidiService {
  private audioContext: AudioContext | null = null;
  private output: AudioNode | null = null;
  private player: InstanceType<typeof MidiPlayer.Player> | null = null;
  private instruments: Record<number, Soundfont> = {};
  private channelPrograms: Record<number, number> = {};
  private activeNotes: Record<string, () => void> = {};
  private playRequest = 0;
  private chordNotes: (() => void)[] = [];
  private chordRequest = 0;
  private songInstrument: SongInstrument = 'original';

  async play(midiUrl: string, onEnd: () => void): Promise<void> {
    this.stop();
    const request = this.playRequest;

    const audioContext = await this.getAudioContext();

    const response = await fetch(midiUrl);
    const arrayBuffer = await response.arrayBuffer();

    const player = new MidiPlayer.Player((event: any) => {
      this.handleEvent(event);
    });
    player.on('endOfFile', onEnd);
    player.loadArrayBuffer(arrayBuffer);

    const songInstrument = InstrumentService.state.song;
    await this.loadInstruments(audioContext, this.getPrograms(player, songInstrument));

    // Stopped or started again while loading
    if (request !== this.playRequest) return;

    this.channelPrograms = {};
    this.activeNotes = {};
    this.player = player;
    this.songInstrument = songInstrument;
    this.player.play();
  }

  /** Loads the samples in advance, so that the first chord sounds without delay */
  async preload(instrument: Instrument): Promise<void> {
    await this.loadInstruments(this.createAudioContext(), new Set([SOUNDS[instrument].program]));
  }

  /** Plays the notes shortly after each other, like a strummed chord */
  async playChord(notes: number[], instrument: Instrument): Promise<void> {
    this.stopChord();
    const request = this.chordRequest;
    const { program } = SOUNDS[instrument];
    const audioContext = await this.getAudioContext();
    await this.loadInstruments(audioContext, new Set([program]));
    if (request !== this.chordRequest) return;

    this.chordNotes = notes.map((note, index) => this.instruments[program].start({
      note,
      time: audioContext.currentTime + index * 0.03,
      velocity: 90,
      duration: CHORD_DURATION,
    }));
  }

  stopChord(): void {
    this.chordRequest++;
    this.chordNotes.forEach((stop) => stop());
    this.chordNotes = [];
  }

  private createAudioContext(): AudioContext {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.output = this.createOutput(this.audioContext);
    }
    return this.audioContext;
  }

  /** Ready to play, call this after a tap of the user */
  private async getAudioContext(): Promise<AudioContext> {
    const audioContext = this.createAudioContext();
    if (audioContext.state === 'suspended') {
      await audioContext.resume();
    }
    return audioContext;
  }

  private getPrograms(player: InstanceType<typeof MidiPlayer.Player>, songInstrument: SongInstrument): Set<number> {
    return songInstrument === 'original' ? this.getUsedPrograms(player) : new Set([SOUNDS[songInstrument].program]);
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
    const sound: Sound = this.songInstrument === 'original'
      ? { program: this.channelPrograms[event.channel] ?? 0 }
      : SOUNDS[this.songInstrument];
    const instrument = this.instruments[sound.program] ?? this.instruments[0] ?? Object.values(this.instruments)[0];
    if (!instrument) return;

    if (event.name === 'Note on' && event.velocity > 0) {
      const key = `${event.channel}-${event.noteNumber}`;
      if (this.activeNotes[key]) this.activeNotes[key]();
      let note: number = event.noteNumber;
      while (sound.lowestNote && note < sound.lowestNote) note += 12;
      this.activeNotes[key] = instrument.start({
        note,
        time: this.audioContext.currentTime,
        velocity: event.velocity,
        duration: sound.maxDuration,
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
