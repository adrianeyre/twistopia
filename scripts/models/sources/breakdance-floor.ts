import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { soft } from '../kit/buildings.ts';
import { PAINT, bar, lathe, rounded, sheet, tube } from '../kit/fairground.ts';
import {
  TURN,
  around,
  booth,
  bulbRing,
  bush,
  hoopAt,
  put,
  round,
  shadedApart,
  star,
} from '../kit/machines.ts';
import type { Point } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { drum, lettering } from '../kit/round.ts';
import { blend, carve, egg, limb, sculpt, slab } from '../kit/sculpt.ts';
import { inlay, platform } from '../kit/spinners.ts';

/** As in the Ride's definition: the walkway, the big record, and the four that spin on it. */
const FLOOR = 0.45;
const DECK = 6.6;
const RECORDS = { count: 4, radius: 3.95, size: 2.62 };
const PIT = 6.85;

const VINYL = '#22232b';
const PINK = '#e8408f';
const LIME = '#b6dc3a';
const AQUA = '#27b8c4';
const SUN = '#ffb928';
const VIOLET = '#6a45b0';
const CHROME = '#ccd4da';

/** A record that lies flat: dark grooves, light that catches them, and a bright label. */
function record(
  part: Part,
  size: number,
  label: number,
  colours: readonly [string, string],
  detail: Detail,
): void {
  part.add('gloss', new CylinderGeometry(size, size, 0.1, pick(detail, 80, 40, 20)), {
    at: [0, -0.05, 0],
    colour: VINYL,
  });
  const rings = pick(detail, 9, 5, 0);
  for (let index = 0; index < rings; index++) {
    const radius = label + 0.12 + ((size - label - 0.2) * (index + 0.5)) / rings;
    inlay(
      part,
      'gloss',
      { inner: radius - 0.035, outer: radius + 0.035, y: 0.004, colour: '#3a3c48' },
      detail,
    );
  }
  // The shine, as two pairs of narrow wedges.
  for (const from of [0.5, 0.5 + Math.PI]) {
    inlay(
      part,
      'gloss',
      { inner: label, outer: size - 0.06, from, to: from + 0.34, y: 0.008, colour: '#565a6b' },
      detail,
    );
    inlay(
      part,
      'gloss',
      {
        inner: label,
        outer: size - 0.06,
        from: from + 0.42,
        to: from + 0.5,
        y: 0.008,
        colour: '#474a59',
      },
      detail,
    );
  }
  inlay(part, 'gloss', { inner: 0.02, outer: label, y: 0.016, colour: colours[0] }, detail);
  for (let index = 0; index < 4; index++) {
    inlay(
      part,
      'gloss',
      {
        inner: label * 0.45,
        outer: label * 0.88,
        from: index * (TURN / 4),
        to: (index + 0.5) * (TURN / 4),
        y: 0.022,
        colour: colours[1],
      },
      detail,
    );
  }
}

/** A spray can as tall as a person, with a drip down its side. */
function can(
  part: Part,
  at: Point,
  size: number,
  colour: string,
  turn: Point,
  detail: Detail,
): void {
  const own = new Part();
  const sides = pick(detail, 26, 14, 8);
  own.add(
    'gloss',
    lathe(
      [
        [0, 0],
        [0.33, 0],
        [0.35, 0.05],
        [0.35, 1.35],
      ],
      sides,
    ),
    { colour },
  );
  own.add(
    'metal',
    lathe(
      [
        [0.36, 1.34],
        [0.36, 1.42],
        [0.24, 1.58],
        [0.16, 1.62],
        [0.1, 1.62],
        [0.1, 1.72],
        [0, 1.72],
      ],
      sides,
    ),
    { colour: CHROME },
  );
  own.add('gloss', new CylinderGeometry(0.09, 0.1, 0.2, sides), {
    at: [0, 1.8, 0],
    colour: '#f6f4ee',
  });
  if (detail < 2) {
    own.add('gloss', new CylinderGeometry(0.356, 0.356, 0.5, sides, 1, true), {
      at: [0, 0.72, 0],
      colour: '#f6f4ee',
    });
    own.add('gloss', star(5, 0.2, 0.09, 0.03), { at: [0, 0.72, 0.35], colour: VIOLET });
    own.add('gold', new TorusGeometry(0.353, 0.02, 6, sides), {
      at: [0, 0.04, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: CHROME,
    });
  }
  part.join(own, { at, size, turn });
}

/** A painted brick wall at the back, with letters like balloons. */
function wall(part: Part, detail: Detail): void {
  const [wide, high] = [12.4, 3.5];
  const own = new Part();
  own.add('matte', soft([wide, high, 0.3], 0.03, detail), {
    at: [0, high / 2, 0],
    colour: '#8a4636',
  });
  if (detail < 2) {
    const rows = pick(detail, 14, 8, 0);
    for (let row = 0; row < rows; row++) {
      const y = ((row + 0.5) / rows) * high;
      for (let brick = 0; brick < pick(detail, 16, 8, 0); brick++) {
        const long = wide / pick(detail, 16, 8, 1);
        const x = (brick - pick(detail, 7.5, 3.5, 0) + (row % 2 ? 0.25 : -0.25)) * long;
        if (Math.abs(x) + long / 2 > wide / 2) continue;
        own.box(
          'matte',
          [long - 0.04, high / rows - 0.04, 0.36],
          { at: [x, y, 0], colour: '#a8563f', vary: 0.12 },
          9,
        );
      }
    }
  }
  own.add('matte', soft([wide + 0.2, 0.16, 0.5], 0.03, detail), {
    at: [0, high + 0.05, 0],
    colour: '#d8d2c4',
  });
  // Clouds of paint behind the words, then each letter twice: its shadow and its face.
  for (const [x, y, size, colour] of [
    [-4.6, 1.9, 1.15, AQUA],
    [-3.1, 2.1, 1.2, VIOLET],
    [-1.4, 1.8, 1.2, AQUA],
    [0.4, 2.1, 1.25, PINK],
    [2.1, 1.8, 1.2, VIOLET],
    [3.7, 2.0, 1.2, AQUA],
    [4.9, 1.8, 0.95, PINK],
  ] as const) {
    own.add('gloss', new CylinderGeometry(size, size, 0.04, pick(detail, 32, 16, 9)), {
      at: [x, y, 0.19 + Math.abs(x) * 0.002],
      turn: [Math.PI / 2, 0, 0],
      colour,
    });
  }
  const word = 'BREAK IT DOWN';
  [...word].forEach((letter, index) => {
    if (letter === ' ' || detail === 2) return;
    const x = (index - (word.length - 1) / 2) * 0.86;
    const y = 1.95 + 0.16 * Math.sin(index * 1.9);
    for (const [dx, dy, dz, colour] of [
      [0.06, -0.07, 0.24, '#20202a'],
      [0, 0, 0.3, [SUN, LIME, '#fff6e6'][index % 3] as string],
    ] as const) {
      const face = new Part();
      lettering(face, letter, { at: [0, 0, 0], height: 1.2, colour, material: 'gloss' }, detail);
      own.join(face, { at: [x + dx, y + dy, dz], turn: [0, 0, 0.12 * Math.sin(index * 2.7)] });
    }
  });
  if (detail < 2) {
    for (const [x, y, long] of [
      [-4.9, 0.95, 0.5],
      [-1.2, 0.8, 0.4],
      [2.4, 0.8, 0.55],
      [4.6, 1.0, 0.35],
    ] as const) {
      own.add('gloss', soft([0.07, long, 0.03], 0.012, detail), {
        at: [x, y - long / 2, 0.2],
        colour: PINK,
      });
      own.add('gloss', new SphereGeometry(0.055, 8, 6), { at: [x, y - long, 0.2], colour: PINK });
    }
  }
  // Lamps on brackets shine down on it.
  for (const x of [-4.4, -1.5, 1.5, 4.4]) {
    bar(own, 'metal', [x, high + 0.1, 0], [x, high + 0.5, 0.45], 0.035, PAINT.iron, detail);
    own.add(
      'metal',
      lathe(
        [
          [0.05, 0.16],
          [0.12, 0.1],
          [0.26, -0.08],
        ],
        pick(detail, 18, 10, 6),
      ),
      {
        at: [x, high + 0.46, 0.52],
        turn: [0.35, 0, 0],
        colour: PAINT.iron,
      },
    );
    own.add('bulb', new SphereGeometry(0.13, pick(detail, 12, 8, 5), pick(detail, 8, 6, 4)), {
      at: [x, high + 0.39, 0.5],
      colour: PAINT.bulb,
    });
  }
  part.join(own, { at: [0, 0.05, -8.2] });
}

function base(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      width: 6,
      depth: 6,
      door: 4.5,
      paving: '#8f939c',
      edge: '#d5d2c8',
      radius: 7.7,
      top: FLOOR,
      side: VIOLET,
      floor: '#5a5f6d',
      inner: PIT,
      trim: CHROME,
      steps: '#a58b6d',
      bulbs: 80,
    },
    detail,
  );
  const sides = pick(detail, 80, 40, 20);
  part.add(
    'matte',
    sheet(sides, 1, (u, v) => round(u * TURN, PIT, 0.1 + v * (FLOOR - 0.1)), true),
    {
      colour: '#33343f',
    },
  );
  part.add('matte', new CylinderGeometry(PIT, PIT, 0.05, sides), {
    at: [0, 0.1, 0],
    colour: '#33343f',
  });
  inlay(part, 'gloss', { inner: PIT, outer: PIT + 0.12, y: FLOOR + 0.006, colour: SUN }, detail);
  // Bright paving stones round the walkway, like the lights of a dance floor.
  const slabs = pick(detail, 36, 36, 18);
  for (let index = 0; index < slabs; index += 1) {
    const from = (index / slabs) * TURN;
    inlay(
      part,
      'gloss',
      {
        inner: 7.08,
        outer: 7.55,
        from: from + 0.018,
        to: from + TURN / slabs - 0.018,
        y: FLOOR + 0.008,
        colour: [PINK, AQUA, LIME, SUN][index % 4] as string,
      },
      detail,
    );
  }
  wall(part, detail);
  can(part, [7.6, 0.08, -6.9], 1.2, PINK, [0, 0.4, 0], detail);
  can(part, [8.05, 0.08, -5.9], 0.95, AQUA, [0, -0.6, 0], detail);
  can(part, [-7.6, 0.08, -6.7], 1.1, LIME, [0, 0.8, 0], detail);
  can(part, [-7.1, 0.4, -5.95], 0.9, SUN, [Math.PI / 2, 0, 0.8], detail);
  // A sheet of card on the ground, where somebody was practising.
  part.add('matte', soft([1.5, 0.03, 1.2], 0.01, detail), {
    at: [7.55, 0.11, 7.0],
    turn: [0, 0.5, 0],
    colour: '#c79a63',
  });
  part.add('matte', soft([1.4, 0.03, 1.1], 0.01, detail), {
    at: [7.5, 0.13, 7.05],
    turn: [0, 0.2, 0],
    colour: '#d6ac76',
  });
  put(
    part,
    booth({ wall: AQUA, roof: PINK, trim: '#fff6e6' }, detail),
    [-7.7, 0.02, 7.6],
    0.7,
    0.85,
  );
  bush(part, [-8.2, 0.05, 5.8], 0.6, '#5c9a4c', detail, SUN);
  bush(part, [8.2, 0.05, 5.4], 0.7, '#5c9a4c', detail, PINK);
  return part;
}

/** The rams under the floor. */
function ram(detail: Detail): Part {
  const part = new Part();
  part.add('metal', new CylinderGeometry(1.0, 1.0, 1.3, pick(detail, 32, 16, 9)), {
    at: [0, -0.95, 0],
    colour: CHROME,
  });
  around(6, (angle) => {
    const [x, , z] = round(angle, 2.6, 0);
    part.add('metal', new CylinderGeometry(0.16, 0.16, 1.3, pick(detail, 14, 8, 5)), {
      at: [x, -1.0, z],
      colour: CHROME,
    });
  });
  hoopAt(part, 'gloss', 2.6, 0.14, -0.45, SUN, detail);
  return part;
}

/** One dancer, upside down on one hand. The hand is at the origin. */
function dancer(detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.045, 0.075, 0.17);
  const skin = '#9a6242';
  const [hoodie, trousers] = [LIME, '#2f3c6e'];
  const body = blend(
    0.07,
    limb([0.0, 0.08, 0], [0.06, 0.52, 0], 0.07, 0.085),
    limb([0.06, 0.5, 0], [0.18, 0.86, 0], 0.085, 0.12),
    limb([0.18, 0.86, 0], [0.12, 1.32, 0], 0.19, 0.17),
    limb([0.36, 0.86, 0.05], [0.78, 0.72, 0.18], 0.1, 0.075),
    limb([0.78, 0.72, 0.18], [0.66, 1.02, 0.32], 0.075, 0.06),
    limb([0.05, 1.36, 0], [-0.44, 1.62, 0.05], 0.14, 0.11),
    limb([-0.44, 1.62, 0.05], [-0.6, 1.2, 0.12], 0.11, 0.09),
    limb([0.2, 1.38, 0], [0.42, 1.86, -0.05], 0.14, 0.11),
    limb([0.42, 1.86, -0.05], [0.86, 2.06, -0.05], 0.105, 0.085),
  );
  part.add(
    'cloth',
    sculpt(body, [-0.85, -0.05, -0.35], [1.1, 2.3, 0.5], cell, (x, y) =>
      y > 1.3 || (x < -0.3 && y > 1.05) ? trousers : y < 0.12 && x < 0.2 ? skin : hoodie,
    ),
  );
  part.add('skin', new SphereGeometry(0.09, pick(detail, 12, 8, 5), pick(detail, 8, 6, 4)), {
    at: [0, 0.06, 0],
    size: [1.2, 0.7, 1.4],
    colour: skin,
  });
  part.add('skin', new SphereGeometry(0.09, pick(detail, 12, 8, 5), pick(detail, 8, 6, 4)), {
    at: [0.64, 1.07, 0.35],
    colour: skin,
  });
  part.add('skin', new SphereGeometry(0.2, pick(detail, 20, 12, 7), pick(detail, 14, 8, 5)), {
    at: [0.34, 0.56, 0.08],
    size: [0.92, 1.08, 0.95],
    colour: skin,
  });
  part.add('gloss', new SphereGeometry(0.215, pick(detail, 20, 12, 7), 7, 0, TURN, 0, 1.35), {
    at: [0.35, 0.53, 0.08],
    turn: [Math.PI, 0, 0.1],
    colour: PINK,
  });
  part.add('gloss', soft([0.26, 0.03, 0.2], 0.012, detail), {
    at: [0.35, 0.47, 0.32],
    colour: PINK,
  });
  for (const [x, y, z, lean] of [
    [-0.66, 1.06, 0.18, 0.3],
    [0.98, 2.1, -0.02, 1.8],
  ] as const) {
    part.add('gloss', rounded([0.17, 0.15, 0.38], 0.06, detail), {
      at: [x, y, z],
      turn: [0.1, 0, lean],
      colour: '#fff6e6',
    });
  }
  return part;
}

/** Three speakers and a tape deck: a boombox as big as a van. It has a front on both sides. */
function boombox(detail: Detail): Part {
  const part = new Part();
  part.add('gloss', rounded([1.95, 1.55, 0.92], 0.14, detail), { at: [0, 0.9, 0], colour: CHROME });
  part.add('gloss', rounded([1.99, 0.42, 0.98], 0.08, detail), { at: [0, 1.44, 0], colour: VINYL });
  for (const side of [0, Math.PI]) {
    const face = new Part();
    for (const x of [-0.58, 0.58]) {
      drum(face, 'gloss', [x, 0.72, 0.46], 0.38, 0.08, VINYL, detail);
      face.add('gloss', new SphereGeometry(0.31, pick(detail, 26, 14, 8), 6, 0, TURN, 0, 1.2), {
        at: [x, 0.72, 0.62],
        turn: [-Math.PI / 2, 0, 0],
        size: [1, 0.45, 1],
        colour: x < 0 ? PINK : AQUA,
      });
      if (detail < 2) {
        for (const radius of [0.38, 0.26]) {
          face.add('metal', new TorusGeometry(radius, 0.022, 6, pick(detail, 36, 18, 9)), {
            at: [x, 0.72, radius > 0.3 ? 0.5 : 0.535],
            colour: CHROME,
          });
        }
        face.add('gloss', new SphereGeometry(0.1, 14, 9), {
          at: [x, 0.72, 0.52],
          size: [1, 1, 0.6],
          colour: SUN,
        });
      }
    }
    face.add('gloss', rounded([0.36, 0.3, 0.06], 0.03, detail), {
      at: [0, 0.98, 0.47],
      colour: VINYL,
    });
    if (detail < 2) {
      for (const x of [-0.08, 0.08])
        drum(face, 'gloss', [x, 0.99, 0.505], 0.055, 0.02, '#fff6e6', detail);
      for (let key = 0; key < 5; key++) {
        face.add('gloss', soft([0.055, 0.05, 0.08], 0.012, detail), {
          at: [(key - 2) * 0.07, 0.76, 0.48],
          colour: key === 0 ? PINK : '#fff6e6',
        });
      }
      // The dancing bars of its display.
      for (let column = 0; column < 13; column++) {
        const high = 0.07 + 0.2 * Math.abs(Math.sin(column * 1.7 + side));
        face.add('glow', soft([0.075, high, 0.03], 0.008, detail), {
          at: [(column - 6) * 0.105, 1.29 + high / 2, 0.495],
          colour: column % 3 === 0 ? PINK : column % 3 === 1 ? LIME : AQUA,
        });
      }
      for (const x of [-0.82, 0.82]) drum(face, 'metal', [x, 1.44, 0.5], 0.1, 0.06, CHROME, detail);
    } else {
      face.add('glow', soft([1.2, 0.2, 0.03], 0.008, detail), {
        at: [0, 1.42, 0.495],
        colour: LIME,
      });
    }
    part.join(face, { turn: [0, side, 0] });
  }
  part.add(
    'metal',
    tube(
      [
        [-0.86, 1.62, 0],
        [-0.84, 1.96, 0],
        [-0.7, 2.06, 0],
        [0, 2.06, 0],
        [0.7, 2.06, 0],
        [0.84, 1.96, 0],
        [0.86, 1.62, 0],
      ],
      0.055,
      detail,
    ),
    {
      colour: CHROME,
    },
  );
  return part;
}

function deck(detail: Detail): Part {
  const part = new Part();
  record(part, DECK, 1.5, [SUN, PINK], detail);
  part.add(
    'gloss',
    lathe(
      [
        [1.0, -0.34],
        [2.4, -0.3],
        [DECK - 0.4, -0.22],
        [DECK + 0.05, -0.1],
        [DECK + 0.05, -0.02],
        [DECK - 0.02, 0.01],
      ],
      pick(detail, 96, 48, 24),
    ),
    { colour: PINK },
  );
  hoopAt(part, 'metal', DECK + 0.05, 0.035, -0.02, CHROME, detail);
  bulbRing(part, DECK + 0.06, -0.12, 84, 0.05, detail);
  // The stage in the middle: a drum, the boombox, and the dancer on top.
  part.add('gloss', new CylinderGeometry(1.14, 1.2, 0.5, pick(detail, 48, 24, 12)), {
    at: [0, 0.26, 0],
    colour: VIOLET,
  });
  hoopAt(part, 'metal', 1.15, 0.035, 0.5, CHROME, detail);
  bulbRing(part, 1.2, 0.3, 22, 0.05, detail);
  put(part, boombox(detail), [0, 0.42, 0], 0.4);
  part.add('gloss', new CylinderGeometry(0.62, 0.66, 0.12, pick(detail, 30, 16, 9)), {
    at: [0, 2.53, 0],
    colour: SUN,
  });
  bar(part, 'metal', [0, 2.4, 0], [0, 2.6, 0], 0.3, CHROME, detail);
  put(part, dancer(detail), [-0.15, 2.58, 0], 0.9, 1.55);
  return part;
}

/** A small record that four trainers spin round on. */
function turntable(detail: Detail): Part {
  const part = new Part();
  record(part, RECORDS.size, 0.62, [AQUA, '#fff6e6'], detail);
  hoopAt(part, 'metal', RECORDS.size, 0.03, -0.01, CHROME, detail);
  part.add('metal', new SphereGeometry(0.16, pick(detail, 16, 9, 6), pick(detail, 10, 6, 4)), {
    at: [0, 0.06, 0],
    colour: CHROME,
  });
  if (detail === 2) return part;
  around(4, (angle) => {
    part.add('metal', new CylinderGeometry(0.5, 0.52, 0.05, pick(detail, 28, 14, 8)), {
      at: round(angle, 1.6, 0.03),
      colour: CHROME,
    });
  });
  return part;
}

interface Kicks {
  readonly upper: string;
  readonly panel: string;
  readonly lace: string;
}

/** A high-topped trainer with a seat for two inside. Its toe points along -Z. */
function trainer({ upper, panel, lace }: Kicks, detail: Detail): Part {
  const part = new Part();
  // Half the width of the sole, for any place along it.
  const half = (z: number) => {
    const share = (z + 1.02) / 2.04;
    return (
      0.6 *
      Math.sqrt(Math.max(0, 1 - Math.abs(share * 2 - 1) ** 3.6)) *
      (0.94 + 0.1 * Math.cos(share * 7 + 2.6))
    );
  };
  const outline = (grow: number) =>
    Array.from(
      { length: pick(detail, 44, 22, 12) + 1 },
      (_, index, all = pick(detail, 44, 22, 12)) => {
        const angle = (index / all) * TURN;
        const z = Math.cos(angle) * 1.02;
        const wide = half(z * 0.9995);
        return [Math.sign(Math.sin(angle)) * wide * grow, z * (1 + (grow - 1) * 0.6)] as const;
      },
    );
  const wall = (from: number, to: number, grow: number, colour: string) => {
    const places = outline(grow);
    part.add(
      'gloss',
      sheet(places.length - 1, 1, (u, v) => {
        const [x, z] = places[Math.round(u * (places.length - 1))] as readonly [number, number];
        return [x, from + (to - from) * v, z];
      }),
      { colour },
    );
    part.add(
      'gloss',
      sheet(places.length - 1, 1, (u, v) => {
        const [x, z] = places[Math.round(u * (places.length - 1))] as readonly [number, number];
        return [x * v, to, z * v];
      }),
      { colour },
    );
  };
  wall(0.02, 0.24, 1.08, '#fff6e6');
  wall(0.09, 0.15, 1.1, panel);
  const cell = pick(detail, 0.05, 0.085, 0.19);
  const form = carve(
    0.05,
    blend(
      0.16,
      egg([0, 0.3, -0.62], [0.56, 0.36, 0.44]),
      slab([0, 0.48, 0.3], [0.58, 0.42, 0.68], 0.26),
      slab([0, 0.92, 0.5], [0.57, 0.36, 0.44], 0.22),
    ),
    slab([0, 1.08, 0.28], [0.485, 0.78, 0.42], 0.16),
    slab([0, 0.6, -0.16], [0.44, 0.26, 0.5], 0.14),
    slab([0, 1.42, -0.5], [0.9, 0.5, 0.52], 0.2),
  );
  part.add(
    'cloth',
    sculpt(form, [-0.72, 0.1, -1.16], [0.72, 1.4, 1.1], cell, (x, y, z) => {
      const inside = Math.abs(x) < 0.5 && z > -0.62 && z < 0.72 && y > 0.36;
      if (inside) return lace;
      if (z < -0.66 && y < 0.62) return '#fff6e6';
      if (z > 0.62 && y > 0.5) return panel;
      return upper;
    }),
  );
  // The seat, with its back against the heel.
  part.add('cloth', soft([0.94, 0.14, 0.5], 0.05, detail), { at: [0, 0.65, 0.3], colour: panel });
  part.add('cloth', soft([0.92, 0.62, 0.12], 0.05, detail), {
    at: [0, 0.98, 0.62],
    turn: [0.1, 0, 0],
    colour: panel,
  });
  if (detail === 2) return part;
  part.add(
    'cloth',
    tube(
      [
        [-0.5, 1.24, 0.3],
        [-0.46, 1.29, 0.66],
        [-0.2, 1.31, 0.86],
        [0.2, 1.31, 0.86],
        [0.46, 1.29, 0.66],
        [0.5, 1.24, 0.3],
      ],
      0.075,
      detail,
    ),
    {
      colour: panel,
    },
  );
  // The tongue, with laces across the front of it.
  part.add('cloth', soft([0.62, 0.52, 0.1], 0.05, detail), {
    at: [0, 0.86, -0.6],
    turn: [-0.5, 0, 0],
    colour: '#fff6e6',
  });
  for (let row = 0; row < 4; row++) {
    const [y, z] = [0.72 + row * 0.11, -0.755 + row * 0.062];
    for (const side of [-1, 1]) {
      bar(part, 'cloth', [side * -0.3, y, z], [side * 0.3, y + 0.1, z + 0.05], 0.028, lace, 1);
      part.add('metal', new TorusGeometry(0.035, 0.013, 5, 10), {
        at: [side * 0.32, y, z + 0.02],
        colour: CHROME,
      });
    }
  }
  for (const side of [-1, 1]) {
    part.add('cloth', new TorusGeometry(0.11, 0.026, 6, 14), {
      at: [side * 0.14, 1.12, -0.6],
      size: [1.3, 0.8, 1],
      turn: [-0.4, 0, side * 0.5],
      colour: lace,
    });
    part.add('gloss', star(4, 0.15, 0.06, 0.03), {
      at: [side * 0.585, 0.92, 0.5],
      turn: [0, (side * Math.PI) / 2, 0],
      colour: lace,
    });
  }
  part.add(
    'metal',
    tube(
      [
        [-0.5, 0.78, 0.36],
        [-0.44, 0.96, 0.02],
        [0, 1.0, -0.04],
        [0.44, 0.96, 0.02],
        [0.5, 0.78, 0.36],
      ],
      0.028,
      detail,
    ),
    {
      colour: CHROME,
    },
  );
  return part;
}

const PAIRS: readonly Kicks[] = [
  { upper: '#d8342c', panel: '#20202a', lace: '#fff6e6' },
  { upper: '#2b74c8', panel: SUN, lace: '#fff6e6' },
  { upper: '#f2efe6', panel: PINK, lace: AQUA },
  { upper: '#3d9a57', panel: '#fff1c8', lace: SUN },
];

export default shadedApart((detail) => ({
  static: base(detail),
  ram: ram(detail),
  deck: deck(detail),
  record: turntable(detail),
  ...Object.fromEntries(PAIRS.map((pair, index) => [`trainer-${index}`, trainer(pair, detail)])),
})) satisfies ModelSource;
