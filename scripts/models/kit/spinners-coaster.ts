import { CylinderGeometry, TorusGeometry } from 'three';
import { COASTER_STYLES } from '../../../src/simulation/coaster/styles.ts';
import type { MaterialName } from '../../../src/rendering/material-names.ts';
import { painted, skin } from './boats.ts';
import { seatFor } from './coaster.ts';
import type { CarLook, Flat, Point } from './coaster.ts';
import { PAINT, bar, lathe, rounded, tube } from './fairground.ts';
import { Part, pick } from './part.ts';
import type { Detail } from './part.ts';

/**
 * What the cars of every spinning Coaster have in common: a low chassis on the rails, and a round
 * cab above it with two pairs of seats, back to back.
 *
 * A car faces -Z, with the top of the rails at a height of 0. The cab turns about the middle of the
 * car. It must stay within 1.12 m of the middle at the sides, below a height of 1.28, where the
 * platform is. Above that, and at the front and back, it can reach 1.45 m.
 */

const { gauge } = COASTER_STYLES.spinning.build;
const FRONT = COASTER_STYLES.spinning.seats.slice(0, 2);
/** The floor of a cab, just under the feet of the riders. */
export const FLOOR = 0.2;
/** A cab is a little longer than it is wide, which leaves room for the riders' toes. */
const LONG = 1.12;
export const SEAT = FRONT[0]?.y ?? 0.62;

/** Wheels, two long beams, a coupling, and the turntable that the cab stands on. */
export function chassis(
  part: Part,
  { frame, wheel, trim }: Readonly<Record<'frame' | 'wheel' | 'trim', string>>,
  detail: Detail,
): void {
  const [reach, size] = [1.31, 0.13];
  for (const x of [-gauge, gauge]) {
    part.add('gloss', rounded([0.13, 0.09, 3.0], 0.03, detail), {
      at: [x, 0.09, 0],
      colour: frame,
    });
    for (const z of [-reach, reach]) {
      part.add('metal', new CylinderGeometry(size, size, 0.09, pick(detail, 20, 10, 6)), {
        at: [x, size, z],
        turn: [0, 0, Math.PI / 2],
        colour: PAINT.steel,
      });
      if (detail === 2) continue;
      part.add('gloss', new TorusGeometry(size * 0.92, size * 0.2, 6, pick(detail, 20, 10, 6)), {
        at: [x, size, z],
        turn: [0, Math.PI / 2, 0],
        colour: wheel,
      });
      const out = x + Math.sign(x) * 0.12;
      part.add('metal', new CylinderGeometry(0.07, 0.07, 0.05, pick(detail, 12, 8, 4)), {
        at: [out, -0.06, z],
        colour: PAINT.iron,
      });
      part.box('metal', [0.05, 0.24, 0.2], {
        at: [x + Math.sign(x) * 0.1, 0.05, z],
        colour: frame,
      });
    }
  }
  for (const z of [-1.52, 1.52]) {
    part.add('gloss', rounded([1.3, 0.15, 0.13], 0.05, detail), { at: [0, 0.14, z], colour: trim });
  }
  part.add('metal', new CylinderGeometry(0.5, 0.56, 0.08, pick(detail, 32, 16, 8)), {
    at: [0, 0.1, 0],
    colour: PAINT.steel,
  });
  if (detail < 2) bar(part, 'metal', [0, 0.1, 1.55], [0, 0.1, 1.8], 0.04, PAINT.iron, detail);
}

export type SeatLook = Pick<CarLook, 'seat' | 'padding' | 'bar'>;

/**
 * Puts the floor, the four seats and a bar across the knees of each pair into the shell of a cab.
 * The shell is made as if it were round.
 */
export function cabSeats(
  shell: Part,
  look: SeatLook & { readonly floor: string },
  detail: Detail,
): Part {
  const { floor, bar: colour, seat: cover, padding } = look;
  const part = new Part();
  shell.add('matte', new CylinderGeometry(1.05, 1.05, 0.03, pick(detail, 40, 20, 10)), {
    at: [0, FLOOR - 0.015, 0],
    colour: floor,
  });
  part.join(shell, { size: [1, 1, LONG] });
  const pair = new Part();
  const seat: CarLook = {
    style: 'spinning',
    frame: PAINT.iron,
    wheel: PAINT.iron,
    holds: 'lap',
    floor: 1,
    seat: cover,
    padding,
    bar: colour,
  };
  for (const place of FRONT) seatFor(pair, seat, place, detail);
  // A box under the seats, so that they do not float.
  pair.add('gloss', rounded([1.3, SEAT - FLOOR - 0.1, 0.44], 0.04, detail), {
    at: [0, (SEAT + FLOOR) / 2 - 0.06, -0.36],
    colour: look.seat,
  });
  if (detail < 2) {
    const z = FRONT[0]?.z ?? 0;
    pair.add(
      'metal',
      tube(
        [
          [-0.72, SEAT - 0.08, z + 0.1],
          [-0.7, SEAT + 0.2, z - 0.24],
          [0, SEAT + 0.23, z - 0.3],
          [0.7, SEAT + 0.2, z - 0.24],
          [0.72, SEAT - 0.08, z + 0.1],
        ],
        0.026,
        detail,
      ),
      { colour: PAINT.steel },
    );
    for (const { x } of FRONT) {
      pair.add('gloss', new CylinderGeometry(0.045, 0.045, 0.42, pick(detail, 12, 8, 4)), {
        at: [x, SEAT + 0.225, z - 0.29],
        turn: [0, 0, Math.PI / 2],
        colour,
      });
    }
  }
  part.join(pair);
  part.join(pair, { turn: [0, Math.PI, 0] });
  return part;
}

/**
 * A round wall that is painted cell by cell, so that any pattern on it has clean edges. The outline
 * runs from its foot to its top. `twist` makes its stripes slant. `colour` is given the place round it and up it, each from 0 to 1.
 */
export function wall(
  part: Part,
  outline: readonly Flat[],
  [across, up]: readonly [number, number],
  colour: (round: number, high: number) => string,
  { twist = 0, material = 'gloss' }: { twist?: number; material?: MaterialName } = {},
): void {
  const at = (u: number, v: number): Point => {
    const place = Math.min(outline.length - 1.0001, v * (outline.length - 1));
    const index = Math.floor(place);
    const [a, b] = [outline[index] as Flat, outline[index + 1] as Flat];
    const share = place - index;
    const radius = a[0] + (b[0] - a[0]) * share;
    const angle = (u + twist * v) * Math.PI * 2;
    return [Math.sin(angle) * radius, a[1] + (b[1] - a[1]) * share, Math.cos(angle) * radius];
  };
  const middle: Point = [0, ((outline[0]?.[1] ?? 0) + (outline.at(-1)?.[1] ?? 1)) / 2, 0];
  part.add(material, painted(skin(across, up, at, middle), across, up, colour));
}

/** The inside of a cab, which follows its outside, and a rim that joins the two. */
export function lining(
  part: Part,
  outline: readonly Flat[],
  colour: string,
  rim: { readonly colour: string; readonly thick: number; readonly material?: MaterialName },
  detail: Detail,
): void {
  const inside = outline
    .filter(([, y]) => y > FLOOR - 0.03)
    .map(([radius, y]): Flat => [radius - 0.05, y]);
  part.add('gloss', lathe([...inside].reverse(), pick(detail, 48, 24, 12)), { colour });
  const [radius, y] = outline.at(-1) as Flat;
  part.add(
    rim.material ?? 'gold',
    new TorusGeometry(radius - 0.025, rim.thick, pick(detail, 8, 6, 4), pick(detail, 56, 28, 12)),
    { at: [0, y, 0], turn: [Math.PI / 2, 0, 0], colour: rim.colour },
  );
}
