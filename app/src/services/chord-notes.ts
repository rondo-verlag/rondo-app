/** Calculates the notes and finger positions of a chord, for instruments without drawn diagrams */

// Semitones above C, German note names
const LETTERS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 10, H: 11 };

// Semitones above the root
const CHORD_TYPES: Record<string, number[]> = {
  '': [0, 4, 7],
  'm': [0, 3, 7],
  '6': [0, 4, 7, 9],
  'm6': [0, 3, 7, 9],
  '7': [0, 4, 7, 10],
  'm7': [0, 3, 7, 10],
  'maj7': [0, 4, 7, 11],
  '9': [0, 4, 7, 10, 14],
  'sus2': [0, 2, 7],
  'sus4': [0, 5, 7],
  '7sus4': [0, 5, 7, 10],
  'dim': [0, 3, 6],
  '+': [0, 4, 8],
};

// With an optional bass note, e.g. Fism7, Asus4, Es7 or Absus4-Db
const CHORD = /^([A-H])(is|es|#|b|s(?!us))?([^-]*)(?:-([A-H])(is|es|#|b|s)?)?$/;

// Low E and F are about as far from the middle of the keyboard
const LOWEST_PIANO_NOTE = 53;

/** Notes of the open strings: G C E A */
export const UKULELE_STRINGS = [67, 60, 64, 69];
const MAX_FRET = 9;
// Usually played this way, although there are positions with fewer fingers
const USUAL_FRETS: Record<string, number[]> = {
  Em: [0, 4, 3, 2],
  Ab: [5, 3, 4, 3],
};
// Frets that a hand can reach at the same time
const MAX_STRETCH = 3;

interface Chord {
  root: number;
  intervals: number[];
  bass: number | null;
}

function parseNote(letter: string, accidental?: string): number {
  // B is already flat in German
  if (!accidental || letter === 'B') {
    return LETTERS[letter];
  }
  return (LETTERS[letter] + (accidental === 'is' || accidental === '#' ? 1 : 11)) % 12;
}

function parseChord(name: string): Chord | null {
  const match = CHORD.exec(name);
  const intervals = match && CHORD_TYPES[match[3]];
  if (!match || !intervals) {
    return null;
  }
  return {
    root: parseNote(match[1], match[2]),
    intervals,
    bass: match[4] ? parseNote(match[4], match[5]) : null,
  };
}

/** Lowest note with this pitch that is not below the limit */
function noteFrom(limit: number, pitch: number): number {
  return limit + (((pitch - limit) % 12) + 12) % 12;
}

/** MIDI notes, the lowest first. Null if we do not know the chord. */
export function getPianoNotes(name: string): number[] | null {
  const chord = parseChord(name);
  if (!chord) {
    return null;
  }
  const { root, intervals, bass } = chord;
  if (bass === null) {
    const rootNote = noteFrom(LOWEST_PIANO_NOTE, root);
    return intervals.map((interval) => rootNote + interval);
  }
  const bassNote = noteFrom(LOWEST_PIANO_NOTE, bass);
  const notes = new Set([bassNote, ...intervals.map((interval) => noteFrom(bassNote, root + interval))]);
  return [...notes].sort((a, b) => a - b);
}

/** Small values are easy to play */
function getDifficulty(frets: number[]): number {
  const fretted = frets.filter((fret) => fret > 0);
  if (!fretted.length) {
    return 0;
  }
  const lowest = Math.min(...fretted);
  // One finger can press several strings, but no open string may lie between them
  const isBarre = !frets.includes(0) && fretted.filter((fret) => fret === lowest).length > 1;
  const fingers = isBarre ? 1 + fretted.filter((fret) => fret > lowest).length : fretted.length;
  return Math.max(...fretted) * 2 + fingers + (Math.max(...fretted) - lowest) + (isBarre ? 1 : 0);
}

/**
 * Frets for the strings G C E A, 0 is an open string. Null if we do not know the chord.
 * The bass note is left out: the ukulele has no low strings.
 */
export function getUkuleleFrets(name: string): number[] | null {
  if (USUAL_FRETS[name]) {
    return USUAL_FRETS[name];
  }
  const chord = parseChord(name);
  if (!chord) {
    return null;
  }
  // Four strings are not enough for chords with five notes, they go without the root
  const intervals = chord.intervals.length > UKULELE_STRINGS.length ? chord.intervals.slice(1) : chord.intervals;
  const pitches = intervals.map((interval) => (chord.root + interval) % 12);

  // All ways to play only notes of the chord
  const options = UKULELE_STRINGS.map((open) =>
    [...Array(MAX_FRET + 1).keys()].filter((fret) => pitches.includes((open + fret) % 12)));
  const positions = options.reduce<number[][]>((all, frets) => all.flatMap((start) => frets.map((fret) => [...start, fret])), [[]]);

  const playable = positions.filter((frets) => {
    const fretted = frets.filter((fret) => fret > 0);
    const isComplete = pitches.every((pitch) => frets.some((fret, string) => (UKULELE_STRINGS[string] + fret) % 12 === pitch));
    return isComplete && Math.max(...fretted) - Math.min(...fretted) <= MAX_STRETCH;
  });
  playable.sort((a, b) => getDifficulty(a) - getDifficulty(b));
  return playable[0] ?? null;
}
