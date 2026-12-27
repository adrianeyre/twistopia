import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import type { BufferGeometry } from 'three';
import type { MaterialName } from '../../../src/rendering/material-names.ts';
import { PAINT, bar, bulb, lathe, rounded, sheet, tube } from './fairground.ts';
import { pick } from './part.ts';
import type { Detail, Part, Placing } from './part.ts';

/** Pieces for Stalls that are not square kiosks: round walls, canopies, cart wheels and signs. */

type Point = readonly [number, number, number];
type Colour = NonNullable<Placing['colour']>;

export interface Bend {
  readonly material: MaterialName;
  readonly colour: Colour;
  /** Distances from the middle to the outside, at the bottom and at the top. */
  readonly radius: readonly [low: number, high: number];
  readonly from: number;
  readonly to: number;
  /** Half the angle left open, in the middle of the side that faces +Z. */
  readonly gap?: number;
  /** Half the angle covered, for a piece that is only at the front. */
  readonly only?: number;
  readonly thick?: number;
  readonly vary?: number;
  readonly at?: Point;
}

/** A piece of round wall with a real thickness. All of it, or with a way through at the front. */
export function bend(part: Part, wall: Bend, detail: Detail): void {
  const { material, colour, radius, from, to, gap = 0, only, thick = 0.07, vary, at } = wall;
  const round = only === undefined ? Math.PI * 2 - gap * 2 : only * 2;
  const start = only === undefined ? gap : -only;
  const across = Math.max(3, Math.round((pick(detail, 48, 24, 10) * round) / (Math.PI * 2)));
  const point = (u: number, r: number, y: number): Point => {
    const angle = start + u * round;
    return [Math.sin(angle) * r, y, Math.cos(angle) * r];
  };
  const [low, high] = radius;
  const placing: Placing = {
    colour,
    ...(vary !== undefined && { vary }),
    ...(at && { at: [...at] as [number, number, number] }),
  };
  const add = (geometry: BufferGeometry) => part.add(material, geometry, placing);
  const rows = detail === 0 ? Math.max(1, Math.round((to - from) / 0.5)) : 1;
  const mix = (a: number, b: number, v: number) => a + (b - a) * v;
  add(sheet(across, rows, (u, v) => point(u, mix(low, high, v), mix(from, to, v))));
  add(sheet(across, rows, (u, v) => point(u, mix(low, high, v) - thick, mix(from, to, v)), true));
  add(sheet(across, 1, (u, v) => point(u, high - thick * v, to)));
  add(sheet(across, 1, (u, v) => point(u, low - thick * v, from), true));
  if (gap === 0 && only === undefined) return;
  for (const end of [0, 1]) {
    add(
      sheet(1, 1, (u, v) => point(end, mix(low, high, v) - thick * u, mix(from, to, v)), end === 1),
    );
  }
}

export interface Canopy {
  readonly at: Point;
  readonly radius: number;
  /** Height of the peak above the edge. */
  readonly rise: number;
  readonly colours: readonly string[];
  readonly panels: number;
  /** How deep the scalloped edge hangs. */
  readonly hem: number;
  /** Above 1 for a roof that sweeps up to its peak, and below 1 for a full, round one. */
  readonly curve?: number;
  /** True for flat sides that meet at the corners. */
  readonly flat?: boolean;
}

/** A striped cloth canopy with a scalloped edge, like a parasol or the top of a carousel. */
export function canopy(part: Part, look: Canopy, detail: Detail): void {
  const { at, radius, rise, colours, panels, hem, curve = 1.35, flat = false } = look;
  const [cx, cy, cz] = at;
  const across = flat ? 1 : pick(detail, 5, 2, 1);
  const place = (angle: number, out: number, y: number): Point => [
    cx + Math.sin(angle) * out,
    cy + y,
    cz + Math.cos(angle) * out,
  ];
  for (let panel = 0; panel < panels; panel++) {
    const start = (panel / panels) * Math.PI * 2;
    const size = (Math.PI * 2) / panels;
    const colour = colours[panel % colours.length] as string;
    part.add(
      'cloth',
      sheet(across, pick(detail, 9, 5, 2), (u, v) =>
        // Each panel sags a little between its ribs.
        place(
          start + u * size,
          radius * (1 - v),
          rise * v ** curve - Math.sin(u * Math.PI) * 0.03 * (1 - v),
        ),
      ),
      { colour },
    );
    if (detail === 2) {
      part.add(
        'cloth',
        sheet(1, 1, (u, v) => place(start + u * size, radius, -hem * 0.8 * v)),
        { colour },
      );
      continue;
    }
    part.add(
      'cloth',
      sheet(pick(detail, 8, 4, 1), 1, (u, v) =>
        place(
          start + u * size,
          radius + 0.015 * v,
          -v * hem * (0.45 + 0.55 * Math.sin(u * Math.PI)),
        ),
      ),
      { colour },
    );
    bar(
      part,
      'metal',
      place(start, radius, 0),
      place(start, 0.03, rise * 0.985),
      0.011,
      PAINT.white,
      2,
    );
  }
}

/** A wooden cart wheel with an iron tyre. It turns about the X axis, or about Z if it is turned. */
export function wheel(
  part: Part,
  at: Point,
  radius: number,
  colour: string,
  detail: Detail,
  spokes = 10,
  turn = Math.PI / 2,
): void {
  const placing = (extra: Placing): Placing => ({ at: [...at], turn: [0, turn, 0], ...extra });
  const [thin, segments] = [pick(detail, 8, 5, 4), pick(detail, 36, 18, 10)];
  part.add('wood', new TorusGeometry(radius * 0.9, radius * 0.075, thin, segments), {
    ...placing({ colour }),
  });
  part.add('metal', new TorusGeometry(radius * 0.975, radius * 0.045, thin, segments), {
    ...placing({ colour: PAINT.iron }),
  });
  part.add(
    'gold',
    new CylinderGeometry(radius * 0.15, radius * 0.15, radius * 0.34, pick(detail, 16, 8, 6)),
    {
      at: [...at],
      turn: [Math.PI / 2, 0, turn],
      colour: PAINT.gold,
    },
  );
  const count = pick(detail, spokes, spokes, Math.ceil(spokes / 2));
  for (let index = 0; index < count; index++) {
    const angle = (index / count) * Math.PI * 2;
    const [up, along] = [Math.cos(angle) * radius * 0.88, Math.sin(angle) * radius * 0.88];
    bar(
      part,
      'wood',
      at,
      [at[0] + Math.cos(turn) * along, at[1] + up, at[2] - Math.sin(turn) * along],
      radius * 0.045,
      colour,
      detail === 0 ? 1 : 2,
    );
  }
}

/** Small bulbs along a line that hangs between two points. */
export function lights(
  part: Part,
  from: Point,
  to: Point,
  { sag, count }: { readonly sag: number; readonly count: number },
  detail: Detail,
): void {
  const at = (share: number): Point => [
    from[0] + (to[0] - from[0]) * share,
    from[1] + (to[1] - from[1]) * share - Math.sin(share * Math.PI) * sag,
    from[2] + (to[2] - from[2]) * share,
  ];
  if (detail < 2) {
    part.add('matte', tube([0, 0.25, 0.5, 0.75, 1].map(at), 0.007, 2), { colour: '#2c2f33' });
  }
  for (let index = 0; index < count; index++) {
    const [x, y, z] = at((index + 0.5) / count);
    bulb(part, [x, y - 0.03, z], 0.035, detail);
  }
}

/** A round stone or timber floor, with a softened edge. */
export function plinth(part: Part, radius: number, colour: string, detail: Detail, tall = 0.14) {
  part.add(
    'matte',
    lathe(
      [
        [radius, 0],
        [radius, tall - 0.03],
        [radius - 0.03, tall],
        [0, tall],
      ],
      pick(detail, 48, 24, 12),
    ),
    { colour },
  );
}

/** A jar or bottle with a coloured lid. */
export function jar(
  part: Part,
  [x, y, z]: Point,
  { wide, tall }: { readonly wide: number; readonly tall: number },
  colours: readonly [body: string, lid: string],
  detail: Detail,
): void {
  if (detail === 2) return;
  const sides = pick(detail, 14, 7, 0);
  part.add(
    'gloss',
    lathe(
      [
        [0, 0],
        [wide * 0.92, 0],
        [wide, tall * 0.08],
        [wide, tall * 0.68],
        [wide * 0.62, tall * 0.8],
        [wide * 0.62, tall * 0.84],
      ],
      sides,
    ),
    { at: [x, y, z], colour: colours[0] },
  );
  part.add('gloss', new CylinderGeometry(wide * 0.7, wide * 0.7, tall * 0.16, sides), {
    at: [x, y + tall * 0.92, z],
    colour: colours[1],
  });
}

/** A painted sign with a gold edge. It faces +Z. */
export function board(
  part: Part,
  [x, y, z]: Point,
  [wide, tall]: readonly [number, number],
  colour: string,
  detail: Detail,
): void {
  part.add('gold', rounded([wide + 0.08, tall + 0.08, 0.05], 0.022, detail), {
    at: [x, y, z],
    colour: PAINT.gold,
  });
  part.add('gloss', rounded([wide, tall, 0.06], 0.022, detail), { at: [x, y, z + 0.006], colour });
}

/** A gold ball, used on the ends of poles. */
export function knob(part: Part, at: Point, radius: number, detail: Detail): void {
  part.add('gold', new SphereGeometry(radius, pick(detail, 16, 8, 5), pick(detail, 12, 6, 4)), {
    at: [...at],
    colour: PAINT.gold,
  });
}
