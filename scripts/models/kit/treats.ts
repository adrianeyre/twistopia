import { CapsuleGeometry, Color, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { PAINT, lathe, rounded, sheet, tube } from './fairground.ts';
import { Part, between, pick, random } from './part.ts';
import type { Detail } from './part.ts';
import { spread } from './plants.ts';
import { blend, egg, ball, sculpt } from './sculpt.ts';
import type { Form } from './sculpt.ts';

/**
 * More things to eat and drink, at the size that a hand holds, with the hand at the origin. The
 * Stalls use the same shapes, much larger, as their signs.
 */

type Point = [number, number, number];

/** A paper cone or cup in stripes, from a narrow foot to a wide mouth. */
function striped(
  part: Part,
  { foot, mouth, from, to }: { foot: number; mouth: number; from: number; to: number },
  colours: readonly string[],
  count: number,
  detail: Detail,
): void {
  for (let index = 0; index < count; index++) {
    const start = (index / count) * Math.PI * 2;
    part.add(
      'matte',
      new CylinderGeometry(
        mouth,
        foot,
        to - from,
        pick(detail, 3, 1, 1),
        1,
        true,
        start,
        (Math.PI * 2) / count,
      ),
      { at: [0, (from + to) / 2, 0], colour: colours[index % colours.length] as string },
    );
  }
}

export function chips(detail: Detail): Part {
  const part = new Part();
  striped(
    part,
    { foot: 0.014, mouth: 0.05, from: -0.07, to: 0.07 },
    [PAINT.red, PAINT.white],
    pick(detail, 14, 10, 6),
    detail,
  );
  // The far side of the paper stands up higher, as a folded cone does.
  part.add(
    'cloth',
    sheet(pick(detail, 10, 5, 2), 1, (u, v) => {
      const angle = Math.PI + (u - 0.5) * 2.4;
      const out = 0.05 + v * 0.008;
      return [
        Math.sin(angle) * out,
        0.069 + v * 0.045 * Math.sin(u * Math.PI),
        Math.cos(angle) * out,
      ];
    }),
    { colour: PAINT.white },
  );
  part.add('matte', new CylinderGeometry(0.046, 0.046, 0.004, pick(detail, 16, 8, 6)), {
    at: [0, 0.062, 0],
    colour: '#c98a2c',
  });
  const count = pick(detail, 24, 13, 6);
  for (let index = 0; index < count; index++) {
    const angle = index * 2.4;
    const out = Math.sqrt((index + 0.3) / count) * 0.036;
    const lean = 0.25 + out * 9;
    const long = spread(0.075, 0.105);
    const low: Point = [Math.sin(angle) * out, 0.045, Math.cos(angle) * out];
    const high: Point = [
      low[0] + Math.sin(angle) * lean * long * 0.55,
      0.045 + long,
      low[2] + Math.cos(angle) * lean * long * 0.55,
    ];
    const { length, ...placing } = between(low, high);
    const thick = pick(detail, 0.0125, 0.0155, 0.022);
    part.add('matte', rounded([thick, length, thick], 0.0025, detail === 0 ? 1 : 2), {
      ...placing,
      colour: (_x, y) => (y > high[1] - 0.012 ? '#c9822a' : '#f0bd4c'),
      vary: 0.12,
    });
  }
  if (detail === 2) return part;
  // A little wooden fork, and some sauce.
  part.add('wood', rounded([0.012, 0.09, 0.003], 0.001, 2), {
    at: [0.022, 0.13, 0.026],
    turn: [0.25, 0.3, -0.35],
    colour: '#d9b27a',
  });
  part.add('gloss', new SphereGeometry(0.018, pick(detail, 14, 8, 0), pick(detail, 10, 6, 0)), {
    at: [-0.012, 0.128, 0.018],
    size: [1.2, 0.55, 1],
    colour: '#b51d18',
  });
  return part;
}

/** One ring doughnut, with its iced side facing +Z and its middle at the origin. */
export function ringDoughnut(icing: string, detail: Detail): Part {
  const part = new Part();
  const [out, thick] = [0.037, 0.0205];
  const around = pick(detail, 40, 20, 10);
  part.add('matte', new TorusGeometry(out, thick, pick(detail, 18, 10, 6), around), {
    colour: (_x, _y, z) => (Math.abs(z) < 0.006 ? '#e9bd7c' : '#c8863d'),
  });
  // Icing covers the front, and runs a different distance down the side at each place.
  const edge = (turn: number) =>
    1.35 + 0.22 * Math.sin(turn * 5) + 0.14 * Math.sin(turn * 9 + 1) + 0.08 * Math.sin(turn * 14);
  const over = (turn: number, bend: number, lift: number): Point => {
    const radius = out + Math.sin(bend) * (thick + lift);
    return [Math.cos(turn) * radius, Math.sin(turn) * radius, Math.cos(bend) * (thick + lift)];
  };
  part.add(
    'gloss',
    sheet(
      around,
      pick(detail, 12, 6, 3),
      (u, v) => {
        const turn = u * Math.PI * 2;
        const bend = (v * 2 - 1) * edge(turn);
        return over(
          turn,
          bend,
          0.0042 * Math.sqrt(Math.max(0, 1 - Math.abs(v * 2 - 1) ** 6)) + 0.0004,
        );
      },
      true,
    ),
    { colour: icing },
  );
  if (detail === 2) return part;
  const colours = ['#f4d13d', '#4db3d6', '#ffffff', '#e2483c', '#6dbb52'];
  for (let index = 0; index < pick(detail, 54, 20, 0); index++) {
    const at = over(random() * Math.PI * 2, spread(-0.95, 0.95), 0.005);
    part.add('gloss', new CapsuleGeometry(0.0013, 0.005, 2, detail === 0 ? 5 : 3), {
      at,
      turn: [spread(-0.5, 0.5), 0, random() * Math.PI],
      size: pick(detail, 1, 1.6, 1),
      colour: colours[index % colours.length] as string,
    });
  }
  return part;
}

export function doughnut(detail: Detail): Part {
  const part = new Part();
  part.join(ringDoughnut('#f08fb4', detail), { at: [0, 0.055, 0], turn: [0.1, 1, 0], size: 1.1 });
  // Held in a folded paper napkin.
  part.add(
    'cloth',
    sheet(pick(detail, 14, 7, 4), 2, (u, v) => {
      const angle = u * Math.PI * 2;
      const wave = 1 + 0.16 * Math.sin(angle * 4);
      const radius = (0.012 + 0.032 * v) * wave;
      return [Math.sin(angle) * radius * 1.3, -0.03 + 0.055 * v, Math.cos(angle) * radius];
    }),
    { colour: PAINT.white },
  );
  return part;
}

/** Spun sugar: a soft heap whose surface runs round and round, as it is wound on to the stick. */
export function candyfloss(detail: Detail, colours = ['#ffb4dc', '#ff8fc8']): Part {
  const part = new Part();
  const [pale, deep] = colours as [string, string];
  const heap = blend(
    0.05,
    egg([0, 0.165, 0], [0.078, 0.07, 0.078]),
    ball([0.012, 0.235, 0.006], 0.052),
    ball([-0.03, 0.2, 0.02], 0.05),
    ball([0.03, 0.15, -0.024], 0.05),
  );
  const strands: Form = (x, y, z) => {
    const angle = Math.atan2(z, x);
    return (
      heap(x, y, z) +
      Math.sin(angle * 2 + y * 170) * 0.0042 +
      Math.sin(angle * 5 - y * 90 + x * 60) * 0.0022
    );
  };
  part.add(
    'matte',
    sculpt(
      detail === 2 ? heap : strands,
      [-0.115, 0.07, -0.115],
      [0.115, 0.315, 0.115],
      pick(detail, 0.0068, 0.014, 0.03),
      (x, y, z) => (Math.sin(Math.atan2(z, x) * 2 + y * 170) > 0.1 ? deep : pale),
    ),
  );
  part.add('matte', new CylinderGeometry(0.0055, 0.0045, 0.2, pick(detail, 8, 5, 4)), {
    at: [0, 0.03, 0],
    colour: '#f3ead6',
  });
  striped(
    part,
    { foot: 0.006, mouth: 0.027, from: -0.045, to: 0.1 },
    [PAINT.white, '#6cc3dc'],
    pick(detail, 10, 8, 6),
    detail,
  );
  return part;
}

export function coffee(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 28, 14, 8);
  part.add(
    'matte',
    lathe(
      [
        [0, -0.06],
        [0.029, -0.06],
        [0.041, 0.07],
      ],
      sides,
    ),
    { colour: PAINT.white },
  );
  // A sleeve of ribbed card, so that nobody burns their fingers.
  const ribs = pick(detail, 36, 14, 8);
  part.add(
    'matte',
    sheet(ribs * (detail === 0 ? 2 : 1), 1, (u, v) => {
      const angle = u * Math.PI * 2;
      const rib = detail === 0 ? 0.0011 * Math.cos(angle * ribs) : 0;
      const radius = 0.0325 + 0.0062 * v + 0.0022 + rib;
      return [Math.sin(angle) * radius, -0.035 + 0.068 * v, Math.cos(angle) * radius];
    }),
    { colour: '#9b6a3e' },
  );
  part.add(
    'gloss',
    lathe(
      [
        [0.0435, 0.066],
        [0.0445, 0.073],
        [0.041, 0.077],
        [0.038, 0.088],
        [0.034, 0.088],
        [0.032, 0.083],
        [0, 0.083],
      ],
      sides,
    ),
    { colour: '#2f2622' },
  );
  if (detail === 2) return part;
  // A coffee bean printed on both sides, and the hole to drink from.
  for (const face of [0, Math.PI]) {
    for (const half of [-1, 1]) {
      part.add('matte', new SphereGeometry(0.0095, pick(detail, 12, 6, 0), pick(detail, 8, 4, 0)), {
        at: [Math.sin(face) * 0.0385 + half * 0.006 * Math.cos(face), 0, Math.cos(face) * 0.0385],
        turn: [0, face, 0.35],
        size: [0.62, 1.15, 0.28],
        colour: '#f6e8c8',
      });
    }
  }
  part.add('matte', new CylinderGeometry(0.004, 0.004, 0.002, 8), {
    at: [0, 0.0885, 0.029],
    turn: [0, 0, 0],
    size: [1.6, 1, 0.7],
    colour: '#0e0b0a',
  });
  return part;
}

/** Colours from the bottom of a slush to its top. */
const FRUIT = ['#2a7fd0', '#7a4fc0', '#d23c78', '#f0544a'];
const fruitAt = (share: number): Color => {
  const place = Math.min(0.999, Math.max(0, share)) * (FRUIT.length - 1);
  const [from, to] = [FRUIT[Math.floor(place)], FRUIT[Math.floor(place) + 1]] as [string, string];
  return new Color(from).lerp(new Color(to), place % 1);
};

export function slush(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 28, 14, 8);
  const rows = pick(detail, 12, 7, 4);
  // The cup is clear, so the drink is what shows, with a white rim and foot.
  part.add(
    'gloss',
    lathe(
      Array.from({ length: rows }, (_, row) => {
        const share = row / (rows - 1);
        return [0.027 + 0.016 * share, -0.055 + 0.125 * share] as const;
      }),
      sides,
    ),
    { colour: (_x, y) => fruitAt((y + 0.055) / 0.16) },
  );
  for (const [radius, y] of [
    [0.044, 0.071],
    [0.0275, -0.056],
  ] as const) {
    part.add('gloss', new TorusGeometry(radius, 0.0028, pick(detail, 8, 5, 3), sides), {
      at: [0, y, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: PAINT.white,
    });
  }
  // A crushed heap on top that is still sparkling with ice.
  const heap: Form = (x, y, z) =>
    egg([0, 0.07, 0], [0.041, 0.036, 0.041])(x, y, z) +
    (detail === 0 ? Math.sin(x * 420) * Math.sin(y * 390) * Math.sin(z * 410) * 0.0022 : 0);
  part.add(
    'gloss',
    sculpt(
      heap,
      [-0.055, 0.055, -0.055],
      [0.055, 0.118, 0.055],
      pick(detail, 0.005, 0.01, 0.022),
      () => '#f2604a',
    ),
  );
  part.add(
    'gloss',
    tube(
      [
        [0.006, 0.06, 0],
        [0.016, 0.13, 0.004],
        [0.026, 0.175, 0.006],
      ],
      0.0046,
      detail,
    ),
    { colour: '#f4d13d' },
  );
  if (detail === 2) return part;
  // Drops of water on the cold cup.
  for (let index = 0; index < pick(detail, 26, 8, 0); index++) {
    const angle = random() * Math.PI * 2;
    const y = spread(-0.045, 0.06);
    const radius = 0.027 + 0.016 * ((y + 0.055) / 0.125);
    part.add('gloss', new SphereGeometry(spread(0.001, 0.0021), 6, 4), {
      at: [Math.sin(angle) * radius, y, Math.cos(angle) * radius],
      colour: '#dff1fa',
    });
  }
  return part;
}
