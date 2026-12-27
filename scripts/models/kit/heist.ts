import { ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import type { Point } from './coaster.ts';
import { bar, lathe, rounded, tube } from './fairground.ts';
import { Part, pick, random } from './part.ts';
import type { Detail } from './part.ts';
import { sweep } from './plants.ts';
import { blend, egg, limb, mirrored, sculpt } from './sculpt.ts';

/** Burglars, sacks of coins and everything else that belongs in, or should not be in, a bank. */

const [BLACK, WHITE, SKIN, SACK, COIN] = ['#1f242b', '#f2f0e6', '#e8b48c', '#b8935c', '#f3b92f'];

/** A pound sign that faces +Z, `high` metres tall, with its middle at the origin. */
export function poundSign(
  high: number,
  colour: string,
  detail: Detail,
  material: 'gloss' | 'gold' | 'glow' = 'gloss',
): Part {
  const part = new Part();
  const at = (x: number, y: number): Point => [x * high, y * high, 0];
  const thick = high * 0.07;
  part.add(
    material,
    tube(
      [
        at(0.27, 0.24),
        at(0.2, 0.41),
        at(0.02, 0.44),
        at(-0.12, 0.3),
        at(-0.1, 0.08),
        at(-0.06, -0.12),
        at(-0.13, -0.32),
        at(-0.27, -0.42),
      ],
      thick,
      detail,
    ),
    { colour },
  );
  part.add(
    material,
    tube([at(-0.28, -0.42), at(-0.05, -0.38), at(0.12, -0.43), at(0.3, -0.36)], thick, detail),
    { colour },
  );
  bar(part, material, at(-0.26, -0.02), at(0.14, -0.02), thick, colour, detail);
  return part;
}

/** A fat sack of coins with a pound sign on both sides. Its bottom is at the origin, 1 m tall. */
export function sack(detail: Detail, isFull = true): Part {
  const part = new Part();
  part.add(
    'matte',
    sweep({
      path: [
        [0, 0, 0],
        [0, 0.35, 0],
        [0, 0.78, 0],
        [0, 1, 0],
      ],
      rows: pick(detail, 16, 9, 5),
      sides: pick(detail, 20, 12, 7),
      radius: (along, side) => {
        const body = 0.42 * Math.sqrt(Math.max(0.02, 1 - ((along - 0.34) / 0.44) ** 2));
        const neck = along > 0.72 ? 0.13 + (along - 0.76) * 0.55 : 0.1;
        return Math.max(body, neck) * (1 + 0.035 * Math.sin(side * 1.9 + along * 6));
      },
    }),
    { colour: (_x, y) => (y < 0.12 ? '#9c7a48' : SACK) },
  );
  part.add(
    'matte',
    new TorusGeometry(0.12, 0.035, pick(detail, 8, 5, 3), pick(detail, 18, 10, 6)),
    {
      at: [0, 0.75, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: '#7a3f2a',
    },
  );
  if (detail < 2)
    for (const side of [1, -1])
      part.join(poundSign(0.42, '#4a3524', detail), {
        at: [0, 0.34, side * 0.425],
        turn: [0, side > 0 ? 0 : Math.PI, 0],
      });
  if (isFull && detail < 2)
    for (let coin = 0; coin < 7; coin++)
      part.add('gold', new CylinderGeometry(0.075, 0.075, 0.02, pick(detail, 14, 8, 5)), {
        at: [Math.cos(coin * 2.2) * 0.1, 1 + (coin % 3) * 0.02, Math.sin(coin * 2.2) * 0.1],
        turn: [0.5 * Math.sin(coin), 0, 0.6 * Math.cos(coin * 2)],
        colour: COIN,
      });
  return part;
}

/** A heap of loose coins. */
export function coins(
  part: Part,
  [x, y, z]: Point,
  radius: number,
  high: number,
  count: number,
  detail: Detail,
): void {
  part.add('gold', new ConeGeometry(radius * 0.94, high * 0.92, pick(detail, 24, 14, 8), 1, true), {
    at: [x, y + high * 0.46, z],
    colour: '#d99a22',
  });
  const total = Math.round(count * pick(detail, 1, 0.35, 0));
  for (let coin = 0; coin < total; coin++) {
    const out = Math.sqrt((coin + 0.5) / total);
    const angle = coin * 2.4;
    part.add('gold', new CylinderGeometry(0.15, 0.15, 0.04, pick(detail, 12, 8, 5)), {
      at: [
        x + Math.cos(angle) * out * radius,
        y + (1 - out) * high + 0.03,
        z + Math.sin(angle) * out * radius,
      ],
      turn: [random() * 0.9 - 0.45, 0, random() * 0.9 - 0.45],
      colour: coin % 4 ? COIN : '#ffd66a',
    });
  }
}

/** A stack of gold bars, narrower at the top. */
export function goldBars(
  part: Part,
  [x, y, z]: Point,
  rows: number,
  turn: number,
  detail: Detail,
  size = 1,
): void {
  const stack = new Part();
  for (let row = 0; row < rows; row++) {
    const count = rows - row;
    for (let index = 0; index < count; index++) {
      const shift = (index - (count - 1) / 2) * 0.34;
      stack.add('gold', rounded([0.3, 0.16, 0.62], 0.03, detail === 0 ? 1 : detail), {
        at: row % 2 ? [0 + shift, 0.09 + row * 0.17, 0] : [shift, 0.09 + row * 0.17, 0.02],
        colour: (index + row) % 3 ? COIN : '#ffcf55',
      });
    }
  }
  part.join(stack, { at: [x, y, z], turn: [0, turn, 0], size });
}

/** The head of a burglar who looks along -Z, half a metre across, with a mask and a very wide grin. */
export function burglarHead(detail: Detail): Part {
  const part = new Part();
  part.add(
    'skin',
    sculpt(
      blend(
        0.07,
        egg([0, 0, 0], [0.24, 0.26, 0.235]),
        egg([0, -0.17, -0.04], [0.21, 0.13, 0.19]),
        egg([0, -0.03, -0.27], [0.075, 0.065, 0.1]),
        mirrored(egg([0.25, -0.03, 0.02], [0.045, 0.075, 0.05])),
      ),
      [-0.36, -0.38, -0.44],
      [0.36, 0.34, 0.32],
      pick(detail, 0.028, 0.05, 0.11),
      (x, y, z) => {
        // Chins like his always need a shave.
        if (y < -0.13 - Math.abs(x) * 0.1 && z < 0.1) return '#b98f74';
        return z < -0.33 ? '#e59a80' : SKIN;
      },
    ),
  );
  // The mask is a band that follows the head, and is knotted at the back.
  part.add('gloss', new CylinderGeometry(0.256, 0.256, 0.15, pick(detail, 32, 16, 9), 1, true), {
    at: [0, 0.055, 0],
    size: [1, 1, 0.985],
    colour: BLACK,
  });
  for (const side of [-1, 1]) {
    part.add('gloss', new SphereGeometry(0.066, pick(detail, 16, 9, 6), pick(detail, 12, 7, 4)), {
      at: [side * 0.095, 0.06, -0.225],
      size: [1.05, 0.95, 0.6],
      colour: '#ffffff',
    });
    part.add('gloss', new SphereGeometry(0.03, 10, 8), {
      at: [side * 0.082, 0.055, -0.262],
      size: [1, 1, 0.5],
      colour: '#15181c',
    });
    if (detail === 2) continue;
    part.add('cloth', rounded([0.07, 0.2, 0.012], 0.005, detail), {
      at: [side * 0.05, -0.02, 0.275],
      turn: [0.25, 0, side * 0.45],
      colour: BLACK,
    });
    part.add('gloss', rounded([0.12, 0.035, 0.04], 0.015, detail), {
      at: [side * 0.1, 0.16, -0.22],
      turn: [0.2, side * 0.35, side * 0.32],
      colour: '#4a3022',
    });
  }
  if (detail < 2) {
    part.add('gloss', new TorusGeometry(0.11, 0.024, 6, pick(detail, 20, 10, 6), Math.PI), {
      at: [0, -0.115, -0.21],
      turn: [-0.35, 0, Math.PI],
      colour: '#ffffff',
    });
    part.add('gloss', new SphereGeometry(0.02, 8, 6), { at: [0.05, -0.215, -0.185], colour: COIN });
  }
  // A woolly hat, rolled up at the edge.
  part.add(
    'matte',
    lathe(
      [
        [0.262, 0],
        [0.255, 0.09],
        [0.2, 0.18],
        [0.1, 0.235],
        [0, 0.25],
      ],
      pick(detail, 30, 16, 8),
    ),
    { at: [0, 0.14, 0.01], colour: BLACK },
  );
  part.add(
    'matte',
    new TorusGeometry(0.245, 0.045, pick(detail, 10, 6, 4), pick(detail, 34, 18, 9)),
    {
      at: [0, 0.155, 0.01],
      turn: [Math.PI / 2, 0, 0],
      colour: '#3a424c',
    },
  );
  part.add('matte', new SphereGeometry(0.06, pick(detail, 12, 8, 5), pick(detail, 10, 6, 4)), {
    at: [0, 0.4, 0.01],
    colour: '#3a424c',
  });
  return part;
}

/** A tube with black and white hoops round it, like the jumper of every burglar in a comic. */
export function striped(
  part: Part,
  path: readonly Point[],
  radius: number,
  stripes: number,
  detail: Detail,
): void {
  const rows = stripes * pick(detail, 4, 2, 1);
  const ring = pick(detail, 18, 10, 6);
  for (const odd of [0, 1])
    for (let stripe = odd; stripe < stripes; stripe += 2) {
      const cut = (share: number): Point => {
        const place = Math.min(0.99999, share) * (path.length - 1);
        const [a, b] = [path[Math.floor(place)], path[Math.floor(place) + 1]] as [Point, Point];
        const part_ = place % 1;
        return [
          a[0] + (b[0] - a[0]) * part_,
          a[1] + (b[1] - a[1]) * part_,
          a[2] + (b[2] - a[2]) * part_,
        ];
      };
      const [from, to] = [cut(stripe / stripes), cut((stripe + 1) / stripes)];
      part.add(
        'matte',
        sweep({
          path: [from, to],
          rows: Math.max(1, Math.round(rows / stripes)),
          sides: ring,
          radius: (along) => radius * (1 + 0.05 * Math.sin(Math.PI * along)),
        }),
        { colour: odd ? BLACK : WHITE },
      );
    }
}

/** A gloved hand, closed round something, at the end of a sleeve that comes from `from`. */
export function arm(
  part: Part,
  from: Point,
  elbow: Point,
  hand: Point,
  thick: number,
  detail: Detail,
): void {
  striped(part, [from, elbow, hand], thick, pick(detail, 8, 8, 4), detail);
  part.add(
    'matte',
    new SphereGeometry(thick * 1.04, pick(detail, 16, 9, 5), pick(detail, 12, 7, 4)),
    {
      at: elbow,
      colour: BLACK,
    },
  );
  part.add(
    'gloss',
    sculpt(
      blend(
        thick * 0.4,
        egg([0, 0, 0], [thick * 1.25, thick * 1.35, thick * 1.2]),
        limb(
          [-thick, -thick * 0.2, -thick * 0.8],
          [thick, -thick * 0.2, -thick * 0.8],
          thick * 0.5,
        ),
      ),
      [-thick * 2.2, -thick * 2, -thick * 2.2],
      [thick * 2.2, thick * 2, thick * 2],
      thick * pick(detail, 0.3, 0.5, 1),
      () => '#f7f4ea',
    ),
    { at: hand },
  );
}
