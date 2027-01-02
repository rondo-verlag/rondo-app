import { reactive } from 'vue';
import { Preferences } from '@capacitor/preferences';

// Every key can be reached within half an octave
export const MAX_TRANSPOSITION = 6;

const PREFERENCE_KEY = 'transpositions';

/**
 * Notes are positions on the circle of fifths: one step to the right is a fifth up, and Fis and Gb
 * are different positions. Moving all chords of a song by the same number of steps keeps the
 * spelling right, e.g. A E Fism becomes B F Gm and never Ais F Gm.
 */
const LETTERS: Record<string, number> = { F: -1, C: 0, G: 1, D: 2, A: 3, E: 4, H: 5, B: -2 };
const NOTE_NAMES = ['Gb', 'Db', 'Ab', 'Eb', 'B', 'F', 'C', 'G', 'D', 'A', 'E', 'H', 'Fis', 'Cis', 'Gis', 'Dis', 'Ais'];
const FIRST_NOTE = -6;
const LAST_NOTE = 10;
// Where the chords of a song in C major lie on average (F C G D A E)
const CENTER = 1.5;

// German note names with an optional bass note, e.g. Fism7, Asus4, Es7 or Absus4-Db
const CHORD = /^([A-H])(is|es|#|b|s(?!us))?((?:maj|m|dim|aug|sus|add|[\d+])*)(?:-([A-H])(is|es|#|b|s)?)?$/;

interface Chord {
  root: number;
  type: string;
  bass: number | null;
}

function parseNote(letter: string, accidental?: string): number {
  // B is already flat in German
  if (!accidental || letter === 'B') {
    return LETTERS[letter];
  }
  return LETTERS[letter] + (accidental === 'is' || accidental === '#' ? 7 : -7);
}

function parseChord(name: string): Chord | null {
  const match = CHORD.exec(name);
  if (!match) {
    return null;
  }
  const [, letter, accidental, type, bassLetter, bassAccidental] = match;
  return {
    root: parseNote(letter, accidental),
    type,
    bass: bassLetter ? parseNote(bassLetter, bassAccidental) : null,
  };
}

function noteName(position: number): string {
  // Simpler names for Eis, His, Ces and so on
  while (position > LAST_NOTE) position -= 12;
  while (position < FIRST_NOTE) position += 12;
  return NOTE_NAMES[position - FIRST_NOTE];
}

/** Steps on the circle of fifths for a number of semitones, in the direction with fewer accidentals */
function getSteps(chords: string[], semitones: number): number {
  const up = (((semitones * 7) % 12) + 12) % 12;
  const roots = chords.map(parseChord).filter((chord) => chord !== null).map(({ root }) => root);
  const average = roots.reduce((sum, root) => sum + root, 0) / (roots.length || 1);
  return Math.abs(average + up - CENTER) <= Math.abs(average + up - 12 - CENTER) ? up : up - 12;
}

function moveChord(name: string, steps: number): string {
  const chord = parseChord(name);
  if (!chord) {
    return name;
  }
  return noteName(chord.root + steps) + chord.type + (chord.bass === null ? '' : '-' + noteName(chord.bass + steps));
}

/** The same for chords that sound the same, e.g. for Cism and Dbm */
export function getChordSound(name: string): string | null {
  const chord = parseChord(name);
  const pitch = (position: number) => ((position % 12) + 12) % 12;
  return chord && [pitch(chord.root), chord.type, chord.bass === null ? '' : pitch(chord.bass)].join('|');
}

/** Moves the chords of a song, `chords` are all its original chords */
export function transposeChords(chords: string[], semitones: number): string[] {
  const steps = getSteps(chords, semitones);
  return semitones ? chords.map((name) => moveChord(name, steps)) : chords;
}

/** Moves the chords in the HTML of a song text */
export function transposeHtml(html: string, chords: string[], semitones: number): string {
  if (!semitones) {
    return html;
  }
  const steps = getSteps(chords, semitones);
  const { body } = new DOMParser().parseFromString(html, 'text/html');
  body.querySelectorAll('.chord > span').forEach((element) => {
    element.textContent = moveChord(element.textContent ?? '', steps);
  });
  return body.innerHTML;
}

/** Remembers for every song by how many semitones its chords are moved */
class TransposeService {
  private readonly state = reactive({ semitones: {} as Record<number, number> });

  constructor() {
    Preferences.get({ key: PREFERENCE_KEY }).then(({ value }) => {
      this.state.semitones = JSON.parse(value ?? '{}');
    });
  }

  public get(songId: number): number {
    return this.state.semitones[songId] ?? 0;
  }

  public set(songId: number, semitones: number) {
    if (semitones) {
      this.state.semitones[songId] = Math.min(MAX_TRANSPOSITION, Math.max(-MAX_TRANSPOSITION, semitones));
    } else {
      delete this.state.semitones[songId];
    }
    Preferences.set({ key: PREFERENCE_KEY, value: JSON.stringify(this.state.semitones) });
  }
}

export default new TransposeService();
