import { Color, CylinderGeometry, SphereGeometry } from 'three';
import { bar, sheet, tube } from './fairground.ts';
import { Part, pick } from './part.ts';
import type { Detail } from './part.ts';
import { bump } from './scenery.ts';
import { blend, limb, sculpt } from './sculpt.ts';
import type { Form } from './sculpt.ts';

/** Shapes for hot, dry places: banded red rock, cacti and bleached skulls. */

type Point = [number, number, number];

const BANDS = [
  '#b8522f',
  '#cf6a3c',
  '#a84428',
  '#dc8450',
  '#c25a33',
  '#e39a62',
  '#b04a2c',
] as const;

/** Red rock in level bands, a little wavy, as rivers and wind leave it. */
export const banded = (x: number, y: number, z: number): Color => {
  const level = y * 1.7 + 0.5 * bump(x * 0.35, y * 0.2, z * 0.35) + 40;
  const [low, share] = [Math.floor(level), level % 1];
  const at = (index: number) => new Color(BANDS[index % BANDS.length] as string);
  return at(low).lerp(at(low + 1), Math.min(1, Math.max(0, (share - 0.75) * 4)));
};

/** Makes the sides of a rock step in and out with its bands. */
export const weathered =
  (form: Form, amount: number): Form =>
  (x, y, z) =>
    form(x, y, z) +
    amount *
      (0.55 * Math.sin(y * 5.3 + 0.8 * bump(x * 0.4, 0, z * 0.4)) +
        0.9 * bump(x * 0.9, y * 0.5, z * 0.9));

export function redRock(
  part: Part,
  form: Form,
  from: Point,
  to: Point,
  cell: number,
  detail: Detail,
  amount = 0.13,
): void {
  part.add(
    'matte',
    sculpt(
      weathered(form, detail === 2 ? amount * 0.4 : amount),
      from,
      to,
      cell * pick(detail, 1, 1.6, 4.4),
      (x, y, z) => `#${banded(x, y, z).getHexString()}`,
    ),
  );
}

/** A tall cactus with arms. Its ribs are folds in the surface. */
export function cactus(
  part: Part,
  [x, y, z]: Point,
  high: number,
  detail: Detail,
  arms = 2,
  turn = 0,
): void {
  const own = new Part();
  const ribs = 9;
  const column = (path: (share: number) => Point, radius: number, long: number) => {
    const sides = ribs * pick(detail, 2, 1, 1) - (detail === 2 ? 3 : 0);
    own.add(
      'leaf',
      sheet(sides, pick(detail, Math.max(6, Math.round(long * 5)), 5, 3), (u, v): Point => {
        const angle = u * Math.PI * 2;
        const cap = v > 0.88 ? Math.sqrt(Math.max(0, 1 - ((v - 0.88) / 0.12) ** 2)) : 1;
        const fold = detail === 0 ? 1 + 0.12 * Math.cos(angle * ribs) : 1;
        const [px, py, pz] = path(v);
        const [qx, qy] = path(Math.min(1, v + 0.02));
        const lean = v < 0.98 ? Math.atan2(qx - px, qy - py) : 0;
        const r = radius * cap * fold;
        return [
          px + Math.sin(angle) * r * Math.cos(lean),
          py - Math.sin(angle) * r * Math.sin(lean),
          pz + Math.cos(angle) * r,
        ];
      }),
      {
        colour: (px, _, pz) => (Math.cos(Math.atan2(px, pz) * ribs) > 0 ? '#5f9550' : '#47793f'),
        vary: 0.06,
      },
    );
  };
  const radius = high * 0.075 + 0.05;
  column((v) => [0, high * v - 0.05, 0], radius, high);
  for (let arm = 0; arm < arms; arm++) {
    const side = arm % 2 ? -1 : 1;
    const low = high * (0.34 + arm * 0.12);
    const [out, up] = [high * 0.2, high * (0.34 - arm * 0.06)];
    column(
      (v) => {
        const bend = Math.min(1, v / 0.45);
        const angle = (bend * Math.PI) / 2;
        return [
          side * out * Math.sin(angle),
          low + out * 0.55 * (1 - Math.cos(angle)) + up * Math.max(0, (v - 0.45) / 0.55),
          0,
        ];
      },
      radius * 0.68,
      up + out,
    );
  }
  if (detail === 0)
    for (let bud = 0; bud < 5; bud++)
      own.add('matte', new SphereGeometry(radius * 0.32, 7, 5), {
        at: [
          Math.sin(bud * 1.26) * radius * 0.55,
          high * 0.965 - 0.03,
          Math.cos(bud * 1.26) * radius * 0.55,
        ],
        colour: '#ff6fa3',
      });
  part.join(own, { at: [x, y, z], turn: [0, turn, 0] });
}

/** The skull of a longhorn, bleached by the Sun. It faces +Z, with its middle at the origin. */
export function longhorn(detail: Detail, wide = 1): Part {
  const part = new Part();
  const form = blend(
    0.1,
    limb([0, 0.12, 0], [0, -0.42, 0.12], 0.2, 0.1),
    limb([-0.2, 0.2, 0], [0.2, 0.2, 0], 0.13, 0.13),
  );
  const eye = (x: number, y: number, z: number) =>
    Math.hypot(Math.abs(x) - 0.17, y - 0.02, z - 0.16) < 0.085 ||
    Math.hypot(Math.abs(x) - 0.045, y + 0.42, z - 0.2) < 0.04;
  part.add(
    'matte',
    sculpt(
      form,
      [-0.45, -0.65, -0.3],
      [0.45, 0.45, 0.4],
      pick(detail, 0.05, 0.08, 0.16),
      (x, y, z) => (eye(x, y, z) ? '#4a3a30' : '#f3e9d6'),
    ),
  );
  for (const side of [-1, 1])
    part.add(
      'matte',
      tube(
        [
          [side * 0.28, 0.2, 0],
          [side * 0.65, 0.17, 0.02],
          [side * 1.0, 0.3, 0.06],
          [side * 1.2, 0.62, 0.08],
        ],
        0.06,
        detail,
      ),
      { colour: (x) => (Math.abs(x) > 0.95 ? '#5a4636' : '#e6d6b8') },
    );
  const whole = new Part();
  whole.join(part, { size: wide });
  return whole;
}

/** A wind pump of the old West, without its wheel. The wheel turns at (0, high, 0.35). */
export function pumpTower(high: number, detail: Detail): Part {
  const part = new Part();
  const corner = (index: number, share: number): Point => {
    const half = 0.95 - share * 0.72;
    return [
      (index === 0 || index === 3 ? -1 : 1) * half,
      share * high,
      (index < 2 ? -1 : 1) * half,
    ];
  };
  const levels = pick(detail, 4, 4, 2);
  for (let index = 0; index < 4; index++) {
    bar(part, 'wood', corner(index, 0), corner(index, 0.97), 0.06, '#8d6a4c', detail === 0 ? 1 : 2);
    for (let level = 0; level < levels; level++) {
      const next = (index + 1) % 4;
      bar(
        part,
        'wood',
        corner(index, (level + 1) / (levels + 0.3)),
        corner(next, (level + 1) / (levels + 0.3)),
        0.035,
        '#8d6a4c',
        2,
      );
      if (detail < 2)
        bar(
          part,
          'wood',
          corner(index, level / (levels + 0.3)),
          corner(next, (level + 1) / (levels + 0.3)),
          0.022,
          '#a17c5a',
          2,
        );
    }
  }
  part.box('wood', [0.8, 0.08, 0.8], { at: [0, high * 0.93, 0], colour: '#8d6a4c' });
  bar(part, 'metal', [0, high * 0.93, 0], [0, high + 0.15, 0], 0.07, '#5b5f66', 1);
  bar(part, 'metal', [0, high, 0.3], [0, high, -1.4], 0.045, '#5b5f66', 1);
  part.box('metal', [0.03, 0.75, 0.9], { at: [0, high, -1.7], colour: '#c0392b' });
  return part;
}

/** The wheel of a wind pump, which faces +Z and turns about Z. */
export function pumpWheel(radius: number, detail: Detail): Part {
  const part = new Part();
  const blades = pick(detail, 16, 12, 8);
  for (let blade = 0; blade < blades; blade++) {
    const vane = new Part();
    vane.box(
      'metal',
      [radius * 0.27, radius * 0.62, 0.02],
      { at: [0, radius * 0.66, 0], turn: [0, 0.5, 0], colour: blade % 4 ? '#d6dbe0' : '#c0392b' },
      99,
    );
    part.join(vane, { turn: [0, 0, (blade / blades) * Math.PI * 2] });
  }
  for (const r of [0.45, 0.86])
    part.add(
      'metal',
      tube(
        Array.from({ length: 13 }, (_, index): Point => [
          Math.sin((index / 12) * Math.PI * 2) * radius * r,
          Math.cos((index / 12) * Math.PI * 2) * radius * r,
          -0.05,
        ]),
        0.022,
        detail,
      ),
      { colour: '#8f979f' },
    );
  part.add('metal', new CylinderGeometry(0.13, 0.13, 0.25, pick(detail, 14, 8, 6)), {
    turn: [Math.PI / 2, 0, 0],
    colour: '#5b5f66',
  });
  return part;
}
