/**
 * Original tunes, written as text. Each lead token is a note name with octave and a length in eighths: `d5:2`.
 * `-` rests. Chords name the bass note and the notes of a soft accompaniment, one entry per bar.
 */
export interface Song { bpm: number; swing: number; voice: 'pluck' | 'bell' | 'reed'; lead: string[]; bars: [string, string][]; drums: boolean }

export const SONGS: Record<'menu' | 'day' | 'cool' | 'night', Song> = {
  menu: {
    bpm: 92, swing: 0.14, voice: 'pluck', drums: false,
    lead: [
      'f4:1 a4:1 c5:2 a4:1 g4:1 f4:2', 'g4:1 bb4:1 d5:2 c5:2 a4:2', 'f4:1 a4:1 c5:1 d5:1 f5:2 d5:2', 'c5:3 bb4:1 g4:2 -:2',
      'a4:1 c5:1 f5:2 e5:1 d5:1 c5:2', 'd5:1 c5:1 bb4:2 a4:1 g4:1 f4:2', 'g4:1 a4:1 bb4:2 g4:1 e4:1 c4:2', 'f4:4 -:4',
    ],
    bars: [['f2', 'a3 c4 f4'], ['g2', 'bb3 d4 g4'], ['d2', 'a3 d4 f4'], ['c2', 'g3 c4 e4'], ['f2', 'a3 c4 f4'], ['bb1', 'bb3 d4 f4'], ['c2', 'g3 bb3 e4'], ['f2', 'a3 c4 f4']],
  },
  day: {
    bpm: 104, swing: 0.1, voice: 'pluck', drums: true,
    lead: [
      'd5:1 -:1 b4:1 d5:1 g4:2 -:2', 'a4:1 b4:1 c5:1 a4:1 f#4:2 -:2', 'g4:1 b4:1 d5:1 e5:1 d5:1 b4:1 g4:2', 'a4:2 e4:1 f#4:1 g4:2 -:2',
      '-:2 e5:1 d5:1 b4:2 g4:2', '-:2 c5:1 b4:1 a4:2 e4:2', 'd4:1 g4:1 b4:1 d5:1 c5:1 a4:1 f#4:2', 'g4:3 -:5',
      'b4:1 d5:1 g5:2 f#5:1 e5:1 d5:2', 'e5:1 d5:1 c5:2 b4:1 a4:1 g4:2', 'a4:1 c5:1 e5:2 d5:1 c5:1 b4:2', 'a4:4 -:4',
      'b4:1 -:1 g4:1 b4:1 d5:2 -:2', 'c5:1 -:1 a4:1 c5:1 e5:2 -:2', 'd5:1 c5:1 b4:1 a4:1 g4:1 f#4:1 e4:1 f#4:1', 'g4:3 -:5',
    ],
    bars: [['g2', 'b3 d4 g4'], ['d2', 'a3 d4 f#4'], ['e2', 'b3 e4 g4'], ['c2', 'c4 e4 g4'], ['e2', 'b3 e4 g4'], ['a2', 'a3 c4 e4'], ['d2', 'a3 c4 f#4'], ['g2', 'b3 d4 g4'],
      ['g2', 'b3 d4 g4'], ['c2', 'c4 e4 g4'], ['a2', 'a3 c4 e4'], ['d2', 'a3 d4 f#4'], ['e2', 'b3 e4 g4'], ['c2', 'c4 e4 g4'], ['d2', 'a3 c4 f#4'], ['g2', 'b3 d4 g4']],
  },
  cool: {
    bpm: 88, swing: 0, voice: 'bell', drums: true,
    lead: [
      'e5:2 b4:2 g4:2 b4:2', 'd5:2 a4:2 f#4:2 -:2', 'c5:2 g4:2 e4:1 g4:1 c5:2', 'b4:3 a4:1 b4:2 -:2',
      'e5:1 f#5:1 g5:2 d5:2 b4:2', 'c5:1 d5:1 e5:2 c5:2 a4:2', 'b4:2 g4:1 a4:1 b4:1 c5:1 d5:2', 'e5:4 -:4',
    ],
    bars: [['e2', 'g3 b3 e4'], ['d2', 'f#3 a3 d4'], ['c2', 'g3 c4 e4'], ['b1', 'f#3 b3 d4'], ['g2', 'g3 b3 d4'], ['a1', 'a3 c4 e4'], ['b1', 'f#3 a3 d4'], ['e2', 'g3 b3 e4']],
  },
  night: {
    bpm: 80, swing: 0.08, voice: 'reed', drums: true,
    lead: [
      'a4:3 c5:1 e5:2 d5:2', 'c5:2 b4:1 a4:1 g4:2 -:2', 'f4:3 a4:1 c5:2 b4:2', 'a4:1 g#4:1 b4:2 e4:2 -:2',
      'a4:1 b4:1 c5:2 e5:2 g5:2', 'f5:2 e5:1 d5:1 c5:2 a4:2', 'd5:2 c5:1 b4:1 a4:1 g#4:1 b4:2', 'a4:4 -:4',
    ],
    bars: [['a1', 'a3 c4 e4'], ['c2', 'g3 c4 e4'], ['f1', 'a3 c4 f4'], ['e2', 'g#3 b3 e4'], ['a1', 'a3 c4 e4'], ['d2', 'a3 d4 f4'], ['e2', 'g#3 b3 d4'], ['a1', 'a3 c4 e4']],
  },
};
const SEMI: Record<string, number> = { c: 0, 'c#': 1, d: 2, 'd#': 3, eb: 3, e: 4, f: 5, 'f#': 6, g: 7, 'g#': 8, ab: 8, a: 9, bb: 10, b: 11 };
export function hz(note: string): number {
  const m = /^([a-g][#b]?)(\d)$/.exec(note);
  if (!m) throw new Error(`Bad note ${note}`);
  return 440 * 2 ** ((SEMI[m[1]] + (+m[2] + 1) * 12 - 69) / 12);
}
