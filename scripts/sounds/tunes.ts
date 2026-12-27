import { below, silence, strike } from './synth.ts';
import type { Samples } from './synth.ts';

/** Two tunes written for this game. Each comes back to where it began, so it can go round. */

type Instrument = (hertz: number, length: number) => Samples;
/** Half-tones above middle C. */
const pitch = (steps: number) => 261.63 * 2 ** (steps / 12);

interface Chord {
  readonly bass: number;
  readonly upper: readonly number[];
}
const C: Chord = { bass: -12, upper: [4, 7, 12] };
const F: Chord = { bass: -7, upper: [5, 9, 12] };
const G: Chord = { bass: -5, upper: [5, 7, 11] };
const Am: Chord = { bass: -3, upper: [4, 9, 12] };
const Dm: Chord = { bass: -10, upper: [5, 9, 14] };
const Em: Chord = { bass: -8, upper: [4, 7, 11] };

/** Pairs of a note and its length in beats. `null` is a rest. */
type Line = readonly (readonly [number | null, number])[];

function sing(out: Samples, line: Line, beat: number, play: Instrument, strength: number): void {
  let at = 0;
  for (const [note, beats] of line) {
    if (note !== null) strike(out, at * beat, play(pitch(note), beats * beat * 0.94), strength);
    at += beats;
  }
}

/** A waltz for a fairground organ. */
export function titleTune(pipe: Instrument, bell: Instrument): Samples {
  const beat = 60 / 138;
  const bars = [C, C, F, F, G, G, C, C, Am, Am, Dm, Dm, G, G, C, G];
  const out = silence(bars.length * 3 * beat);
  bars.forEach(({ bass, upper }, bar) => {
    strike(out, bar * 3 * beat, pipe(pitch(bass), beat * 0.85), 0.55);
    for (const second of [1, 2]) {
      for (const note of upper) {
        strike(out, (bar * 3 + second) * beat, pipe(pitch(note), beat * 0.45), 0.13);
      }
    }
  });
  const tune: Line = [
    ...([
      [16, 2],
      [19, 1],
      [24, 3],
      [21, 2],
      [17, 1],
      [21, 3],
    ] as const),
    ...([
      [19, 1],
      [17, 1],
      [14, 1],
      [11, 2],
      [14, 1],
      [16, 3],
      [null, 3],
    ] as const),
    ...([
      [21, 2],
      [24, 1],
      [28, 2],
      [24, 1],
      [26, 2],
      [21, 1],
      [17, 3],
    ] as const),
    ...([
      [19, 1],
      [23, 1],
      [26, 1],
      [23, 2],
      [19, 1],
      [24, 3],
      [19, 3],
    ] as const),
  ];
  sing(out, tune, beat, pipe, 0.5);
  sing(out, tune, beat, (hertz) => bell(hertz * 2, 0.18), 0.12);
  return out;
}

/** Something calm, which can go round for a long time without being noticed. */
export function parkTune(pipe: Instrument, bell: Instrument): Samples {
  const beat = 60 / 96;
  const bars = [C, Em, F, G, Am, Em, F, G, C, Am, Dm, G, F, G, C, C];
  const out = silence(bars.length * 4 * beat);
  bars.forEach(({ bass, upper }, bar) => {
    const at = bar * 4 * beat;
    strike(out, at, below(pipe(pitch(bass), beat * 1.9), 500), 0.5);
    strike(out, at + beat * 2, below(pipe(pitch(bass + 7), beat * 1.6), 500), 0.3);
    // The chord is picked, one note after another, as on a music box.
    [...upper, upper[1] as number].forEach((note, index) => {
      strike(out, at + (index + 0.5) * beat, bell(pitch(note), 0.3), 0.2);
    });
  });
  const tune: Line = [
    ...([
      [null, 1],
      [16, 1],
      [19, 2],
      [23, 3],
      [19, 1],
      [21, 2],
      [17, 2],
      [19, 4],
    ] as const),
    ...([
      [null, 1],
      [24, 1],
      [21, 2],
      [19, 3],
      [16, 1],
      [17, 2],
      [21, 2],
      [23, 4],
    ] as const),
    ...([
      [24, 2],
      [19, 2],
      [21, 3],
      [16, 1],
      [17, 2],
      [14, 2],
      [19, 4],
    ] as const),
    ...([
      [21, 2],
      [17, 2],
      [19, 2],
      [14, 2],
      [16, 4],
      [null, 4],
    ] as const),
  ];
  sing(out, tune, beat, (hertz, length) => below(pipe(hertz, length), 1800), 0.3);
  return out;
}
