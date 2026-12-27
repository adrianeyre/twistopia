import {
  below,
  buzz,
  draw,
  dying,
  level,
  loop,
  mix,
  near,
  noise,
  shaped,
  silence,
  sine,
  strike,
} from './synth.ts';
import type { Samples } from './synth.ts';
import { parkTune, titleTune } from './tunes.ts';

export interface Recipe {
  readonly title: string;
  readonly make: () => Samples;
}

const BLEND = 0.35;
/** Whole turns of a wobble fit in this time, so that it carries on evenly. */
const TURN = 3;

const wobble = (seconds: number, turns: number, depth: number): number =>
  1 - depth / 2 + (depth / 2) * sine(turns / TURN, seconds);
const over = TURN + BLEND;
const hiss = (seed: number, hertz: number, focus: number) => near(noise(over, seed), hertz, focus);

/** A motor: a low hum with some rush of air. */
const motor = (hertz: number, overtones: number, air: Samples, airiness: number, turns = 2) =>
  level(
    mix(
      // Whole numbers of waves fit in the loop, so the hum needs no blending.
      [
        draw(TURN, (t) => buzz(hertz, t, overtones, 1.3) * 0.5 * wobble(t, turns, 0.35)),
        1 - airiness,
      ],
      [level(loop(air, BLEND)), airiness],
    ),
  );

/** A metal bar that is struck. */
const bell = (hertz: number, length: number): Samples =>
  draw(length * 5, (t) => {
    const ring = (times: number, strength: number, share: number) =>
      sine(hertz * times, t) * strength * dying(t, length * share);
    return ring(1, 0.6, 1) + ring(2.76, 0.28, 0.5) + ring(5.4, 0.12, 0.25);
  });
/** A knock of something heavy. */
const knock = (hertz: number, length: number, seed: number): Samples =>
  mix(
    [draw(length * 5, (t) => sine(hertz * (1 + dying(t, 0.02)), t) * dying(t, length)), 0.8],
    [shaped(near(noise(length * 5, seed), hertz * 6, 1.2), (t) => dying(t, length / 3)), 0.9],
  );
/** A pipe of a fairground organ. */
const pipe = (hertz: number, length: number): Samples =>
  draw(length, (t) => {
    const edge = Math.min(1, t / 0.03, (length - t) / 0.06);
    const shake = 1 + 0.004 * sine(5.5, t);
    return (
      Math.max(0, edge) *
      (sine(hertz * shake, t) * 0.55 +
        sine(hertz * 2 * shake, t) * 0.25 +
        sine(hertz * 3 * shake, t) * 0.12)
    );
  });
const pattern = (
  length: number,
  hits: readonly (readonly [at: number, sound: Samples, strength: number])[],
): Samples => {
  const out = silence(length);
  for (const [at, sound, strength] of hits) strike(out, at, sound, strength);
  return out;
};
/** Voices: noise through the shape of a mouth, rising and falling. */
const voices = (seconds: number, seed: number, high: number): Samples =>
  mix(
    [shaped(near(noise(seconds, seed), 520 * high, 3), (t) => 0.6 + 0.4 * sine(3.1, t)), 1],
    [shaped(near(noise(seconds, seed + 7), 1150 * high, 4), (t) => 0.6 + 0.4 * sine(4.3, t)), 0.6],
    [shaped(near(noise(seconds, seed + 13), 330 * high, 3), (t) => 0.6 + 0.4 * sine(2.3, t)), 0.8],
  );

const NOTES = { C: 523.25, D: 587.33, E: 659.25, F: 698.46, G: 783.99, A: 880 } as const;

export const SOUNDS: Readonly<Record<string, Recipe>> = {
  // One for each ride engine.
  'engine-arm-lifter': {
    title: 'Arms that rise and fall on compressed air',
    make: () =>
      motor(
        82,
        6,
        shaped(hiss(3, 2400, 0.8), (t) => Math.max(0.1, sine(1 / TURN, t))),
        0.45,
        3,
      ),
  },
  'engine-big-wheel': {
    title: 'A big wheel that turns slowly',
    make: () =>
      level(
        mix(
          [motor(46, 5, hiss(5, 300, 1), 0.35, 1), 0.8],
          [
            pattern(TURN, [
              [0.4, knock(150, 0.05, 9), 0.2],
              [1.9, knock(130, 0.05, 11), 0.16],
            ]),
            1,
          ],
        ),
      ),
  },
  'engine-carousel': {
    title: 'A carousel organ',
    make: () => {
      const bar = 0.75;
      const tune = ['E', 'G', 'C', 'D', 'F', 'A', 'C', 'E', 'G', 'F', 'D', 'G'] as const;
      return level(
        pattern(
          bar * 4,
          tune.flatMap((note, index) => {
            const at = index * (bar / 3);
            const chord: [number, Samples, number][] =
              index % 3 === 0
                ? [[at, pipe(index % 6 === 0 ? 130.8 : 98, 0.24), 0.8]]
                : [
                    [at, pipe(329.6, 0.12), 0.25],
                    [at, pipe(392, 0.12), 0.25],
                  ];
            return [[at, pipe(NOTES[note], 0.23), 0.6] as const, ...chord];
          }),
        ),
      );
    },
  },
  'engine-dark-ride': {
    title: 'Small cars on a hidden track',
    make: () =>
      level(
        mix(
          [motor(58, 8, hiss(17, 700, 1.4), 0.4, 3), 0.8],
          [
            pattern(
              TURN,
              [0, 0.75, 1.5, 2.25].map((at) => [at, knock(210, 0.03, 19), 0.25] as const),
            ),
            1,
          ],
        ),
      ),
  },
  'engine-driving': {
    title: 'Small cars that hum and bump',
    make: () =>
      level(
        mix(
          [motor(118, 9, hiss(23, 1500, 1.2), 0.25, 4), 0.8],
          [
            pattern(TURN, [
              [0.9, knock(95, 0.07, 25), 0.35],
              [2.4, knock(110, 0.06, 27), 0.25],
            ]),
            1,
          ],
        ),
      ),
  },
  'engine-drop-tower': {
    title: 'A winch, and a rush of air',
    make: () =>
      motor(
        96,
        10,
        shaped(hiss(29, 900, 0.7), (t) => wobble(t, 1, 0.8)),
        0.55,
        6,
      ),
  },
  'engine-pendulum': {
    title: 'A heavy swing that rushes past',
    make: () =>
      motor(
        40,
        4,
        shaped(hiss(31, 480, 0.8), (t) => sine(1 / TURN, t) ** 2 + 0.05),
        0.72,
        2,
      ),
  },
  'engine-route': {
    title: 'Feet and mats on wood',
    make: () =>
      level(
        mix(
          [level(loop(hiss(37, 1300, 0.7), BLEND)), 0.25],
          [
            pattern(
              TURN,
              [0.1, 0.55, 0.95, 1.5, 1.85, 2.4, 2.8].map(
                (at, index) => [at, knock(160 + (index % 3) * 22, 0.045, 41 + index), 0.6] as const,
              ),
            ),
            1,
          ],
        ),
      ),
  },
  'engine-show': {
    title: 'Music behind closed doors',
    make: () =>
      level(
        below(
          pattern(
            TURN,
            [130.8, 164.8, 196, 164.8, 146.8, 174.6].map(
              (hertz, index) => [index * 0.5, pipe(hertz, 0.46), 0.6] as const,
            ),
          ),
          700,
        ),
      ),
  },
  'engine-spinner': {
    title: 'A floor that spins and rumbles',
    make: () =>
      motor(
        70,
        9,
        shaped(hiss(43, 620, 1), (t) => wobble(t, 6, 0.7)),
        0.5,
        6,
      ),
  },
  'engine-swing': {
    title: 'Chairs that fly through the air',
    make: () =>
      motor(
        62,
        5,
        shaped(hiss(47, 1100, 0.7), (t) => wobble(t, 3, 0.6)),
        0.65,
        3,
      ),
  },
  'engine-thrill': {
    title: 'A strong motor at full speed',
    make: () =>
      motor(
        88,
        14,
        shaped(hiss(53, 800, 0.6), (t) => wobble(t, 3, 0.9)),
        0.5,
        3,
      ),
  },
  'engine-transport': {
    title: 'A small train on its rails',
    make: () => {
      const clack = knock(260, 0.03, 59);
      const beats = [0, 0.16, 0.75, 0.91, 1.5, 1.66, 2.25, 2.41];
      return level(
        mix(
          [motor(54, 6, hiss(61, 520, 1), 0.45, 4), 0.7],
          [
            pattern(
              TURN,
              beats.map((at) => [at, clack, 0.4] as const),
            ),
            1,
          ],
        ),
      );
    },
  },
  'engine-walk-through': {
    title: 'Creaks and footsteps in an old house',
    make: () => {
      const creak = draw(0.7, (t) => {
        const strength = Math.max(0, sine(1 / 1.4, t));
        return buzz(170 + 60 * sine(1.1, t), t, 10, 0.8) * strength * (0.5 + 0.5 * sine(31, t));
      });
      return level(
        pattern(TURN, [
          [0.2, level(creak), 0.35],
          [1.2, knock(120, 0.05, 67), 0.6],
          [1.65, knock(108, 0.05, 71), 0.5],
          [2.1, knock(122, 0.05, 73), 0.55],
        ]),
      );
    },
  },
  'engine-water': {
    title: 'Water that rushes and splashes',
    make: () =>
      level(
        loop(
          mix(
            [level(hiss(79, 900, 0.5)), 0.7],
            [level(shaped(hiss(83, 2600, 0.6), (t) => wobble(t, 4, 0.8))), 0.35],
            [level(shaped(hiss(89, 380, 0.8), (t) => wobble(t, 2, 0.6))), 0.5],
          ),
          BLEND,
        ),
      ),
  },

  // Coasters.
  'coaster-rolling': {
    title: 'A Coaster train at speed',
    make: () => motor(66, 12, mix([hiss(97, 420, 0.7), 1], [hiss(101, 1700, 0.8), 0.45]), 0.75, 9),
  },
  'coaster-chain': {
    title: 'The chain of a lift hill',
    make: () => {
      const click = mix([knock(420, 0.014, 103), 1], [bell(1900, 0.012), 0.25]);
      const beats = Array.from({ length: 24 }, (_, index) => index * (TURN / 24));
      return level(
        mix(
          [motor(74, 6, hiss(107, 500, 1), 0.3, 3), 0.3],
          [
            pattern(
              TURN,
              beats.map((at) => [at, click, 0.8] as const),
            ),
            1,
          ],
        ),
      );
    },
  },
  screams: {
    title: 'Riders who scream with delight',
    make: () => {
      const one = (hertz: number, at: number, length: number) =>
        draw(2.2, (t) => {
          const share = (t - at) / length;
          if (share < 0 || share > 1) return 0;
          const pitch = hertz * (1 + 0.16 * Math.sin(share * Math.PI));
          return buzz(pitch, t, 7, 0.9) * Math.sin(share * Math.PI) * (0.8 + 0.2 * sine(7, t));
        });
      return level(
        mix(
          [one(720, 0, 1.7), 0.35],
          [one(880, 0.18, 1.6), 0.3],
          [one(640, 0.3, 1.8), 0.35],
          [level(shaped(voices(2.2, 109, 1.7), (t) => Math.max(0, sine(1 / 4.4, t)))), 0.6],
        ),
      );
    },
  },

  // People, Stalls and the weather.
  crowd: {
    title: 'A crowd that talks and laughs',
    make: () =>
      level(loop(mix([voices(5 + BLEND, 113, 1), 1], [voices(5 + BLEND, 127, 1.35), 0.7]), BLEND)),
  },
  stall: {
    title: 'A busy Stall: something sizzles, and a till rings',
    make: () => {
      const till = mix([bell(1568, 0.16), 0.6], [bell(2093, 0.2), 0.5]);
      return level(
        mix(
          [level(loop(near(noise(4 + BLEND, 131), 4200, 0.7), BLEND)), 0.12],
          [
            pattern(4, [
              [0.7, knock(300, 0.02, 137), 0.4],
              [0.85, till, 0.6],
              [2.6, knock(240, 0.03, 139), 0.35],
            ]),
            1,
          ],
        ),
      );
    },
  },
  rain: {
    title: 'Steady rain',
    make: () => {
      const drop = (hertz: number) => draw(0.04, (t) => sine(hertz, t) * dying(t, 0.006));
      const drops = Array.from({ length: 60 }, (_, index) => {
        const at = (index * 0.0797 * 13) % 4;
        return [at, drop(1500 + ((index * 397) % 1400)), 0.25] as const;
      });
      return level(
        mix(
          [level(loop(near(noise(4 + BLEND, 151), 3200, 0.4), BLEND)), 0.6],
          [pattern(4, drops), 0.5],
        ),
      );
    },
  },
  wind: {
    title: 'Wind over the park',
    make: () =>
      level(
        loop(
          mix(
            [shaped(near(noise(6 + BLEND, 157), 310, 1.6), (t) => 0.6 + 0.4 * sine(1 / 6, t)), 1],
            [shaped(near(noise(6 + BLEND, 163), 620, 2.4), (t) => 0.5 + 0.5 * sine(1 / 3, t)), 0.4],
          ),
          BLEND,
        ),
      ),
  },
  birds: {
    title: 'Birds on a fine day',
    make: () => {
      const chirp = (hertz: number, sweep: number) =>
        draw(0.12, (t) => sine(hertz + sweep * t, t) * Math.sin((t / 0.12) * Math.PI));
      return level(
        pattern(7, [
          ...[0.4, 0.56, 0.72].map((at) => [at, chirp(3100, 4200), 0.6] as const),
          ...[2.6, 2.74].map((at) => [at, chirp(2500, -2600), 0.45] as const),
          ...[4.3, 4.44, 4.58, 4.72].map((at) => [at, chirp(3600, 2100), 0.4] as const),
          ...[6.1].map((at) => [at, chirp(2800, 3300), 0.5] as const),
        ]),
      );
    },
  },

  // Things that happen once.
  breakdown: {
    title: 'A Ride that breaks down',
    make: () =>
      level(
        mix(
          [draw(1.3, (t) => buzz(150 * dying(t, 0.9), t, 10, 0.9) * dying(t, 0.3)), 0.5],
          [
            pattern(1.3, [
              [0, knock(85, 0.12, 167), 1],
              [0.28, knock(120, 0.08, 173), 0.7],
              [0.5, bell(410, 0.12), 0.35],
            ]),
            1,
          ],
        ),
      ),
  },
  build: {
    title: 'Something is built',
    make: () =>
      level(
        pattern(0.6, [
          [0, knock(190, 0.05, 179), 1],
          [0.13, knock(240, 0.05, 181), 0.8],
        ]),
      ),
  },
  firework: {
    title: 'A firework far overhead',
    // A soft thud and then a crackle, with no sharp beginning to make anybody jump.
    make: () =>
      level(
        mix(
          [shaped(below(noise(1.7, 191), 190), (t) => Math.min(1, t / 0.03) * dying(t, 0.28)), 1],
          [
            pattern(
              1.7,
              Array.from({ length: 22 }, (_, index) => {
                const at = 0.32 + ((index * 0.618) % 1) * 1.05;
                return [at, knock(900 + index * 70, 0.008, 193 + index), 0.12 * (1.6 - at)];
              }),
            ),
            0.7,
          ],
        ),
      ),
  },
  news: {
    title: 'A chime for good news',
    make: () =>
      level(
        pattern(1.6, [
          [0, bell(784, 0.25), 0.7],
          [0.14, bell(1046.5, 0.28), 0.7],
        ]),
      ),
  },
  won: {
    title: 'A fanfare for a finished challenge',
    make: () =>
      level(
        pattern(
          2.6,
          (
            [
              [0, 'C', 0.2],
              [0.2, 'E', 0.2],
              [0.4, 'G', 0.2],
              [0.6, 'C', 1.4],
            ] as const
          ).flatMap(([at, note, length], index) =>
            [index === 3 ? 2 : 1, 0.5].map(
              (times) => [at, pipe(NOTES[note] * times, length), 0.6] as const,
            ),
          ),
        ),
      ),
  },

  // Music.
  'music-title': { title: 'The Big Wheel Waltz', make: () => level(titleTune(pipe, bell)) },
  'music-park': { title: 'A Fine Day Out', make: () => level(parkTune(pipe, bell)) },
};
