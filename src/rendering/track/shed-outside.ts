import { Color } from 'three';
import type { CoasterTheme } from '../../simulation/content/schema.ts';
import type { Vector } from '../../simulation/vector.ts';
import type { MaterialName } from '../material-names.ts';
import type { RoofShape } from './shed-roof.ts';
import { baysOf, edging, upright } from './shed-walls.ts';
import type { Run, Stuff } from './shed-walls.ts';

/** How the building over an indoor Coaster looks from outside, for each kind of building. */

export type ShedLook = NonNullable<CoasterTheme['shed']>;
export type Outside = NonNullable<ShedLook['outside']>;

export interface Manner {
  /** The surface of its trim, and of the balls that decorate it. */
  readonly trims: MaterialName;
  readonly balls: MaterialName;
  readonly roof: MaterialName;
  readonly shape: (look: ShedLook) => RoofShape;
  /** Decorates one straight wall. */
  readonly wall: (run: Run, look: ShedLook, stuff: Stuff) => void;
  /** The frame round one of the two gaps for the train. */
  readonly mouth: (run: Run, rails: number, look: ShedLook, stuff: Stuff) => void;
  /** Something on a flat part of the roof. `place` is on its surface. */
  readonly topping: (place: Vector, count: number, look: ShedLook, stuff: Stuff) => void;
}

/** The gap that the train goes through, measured from the rails. */
export const MOUTH = { below: 1.1, above: 2.7 } as const;

/** The same rough number for the same place every time, from 0 to 1. */
export const rough = (a: number, b: number): number => {
  const value = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return value - Math.floor(value);
};
const mix = (a: number, b: number, share: number) => a + (b - a) * share;
const smooth = (value: number) => {
  const share = Math.min(1, Math.max(0, value));
  return share * share * (3 - 2 * share);
};
export const shade = (colour: string, amount: number): string =>
  `#${new Color(colour).multiplyScalar(amount).getHexString()}`;
const light = ({ lights }: ShedLook, index: number) => lights[index % lights.length] as string;
/** A number that belongs to one wall, so that neighbours are not all the same. */
const seedOf = ({ at }: Run) => {
  const { x, z } = at(0, 0);
  return Math.round(x * 0.7 + z * 1.3 + 500);
};
const lift = ({ x, y, z }: Vector, by: number): Vector => ({ x, y: y + by, z });

/** An arch of blocks, standing on the wall. Its middle is where the round part begins. */
function arch(
  into: Stuff['walls'],
  { at, out }: Run,
  [along, y, away]: readonly [number, number, number],
  radius: number,
  wide: number,
  deep: number,
  colour: string,
  parts = 13,
): void {
  const point = (index: number) => {
    const angle = Math.PI * (index / parts);
    return at(along + Math.cos(angle) * radius, y + Math.sin(angle) * radius, away);
  };
  for (let index = 0; index < parts; index++) {
    // Each block reaches a little under the next one.
    into.bar(
      point(index - (index > 0 ? 0.08 : 0)),
      point(index + 1 + (index < parts - 1 ? 0.08 : 0)),
      wide,
      deep + (index % 2) * 0.02,
      colour,
      out,
    );
  }
}

/** A round plate against the wall. */
function plate(
  into: Stuff['columns'],
  { at }: Run,
  [along, y, away]: readonly [number, number, number],
  across: number,
  thick: number,
  colour: string,
): void {
  into.bar(at(along, y, away), at(along, y, away + thick), across, across, colour);
}

/** A row of bulbs along the edge of the roof. */
function bulbsAlong(
  { bulbs }: Stuff,
  run: Run,
  y: number,
  away: number,
  gap: number,
  colour: string,
) {
  const { long, at } = run;
  const count = Math.max(1, Math.round(long / gap));
  for (let index = 0; index < count; index++) {
    const along = ((index + 0.5) * long) / count;
    bulbs.bar(at(along, y - 0.1, away), at(along, y + 0.1, away), 0.2, 0.2, colour);
  }
}

// -------------------------------------------------------------------------------------------------
// An observatory: smooth curves, planets on the walls and a trail of stars.

const observatory: Manner = {
  trims: 'metal',
  balls: 'gloss',
  roof: 'gloss',
  shape: ({ roof, walls, trim }) => {
    const [dark, pale, seam] = [new Color(roof), new Color(walls), new Color(trim)];
    return {
      rise: (distance) => 0.35 + 1.55 * Math.sqrt(1 - (1 - Math.min(1, distance / 4.4)) ** 2),
      paint: (distance, x, z) => {
        // Bright bands where the curve ends, and long panels in two shades of night.
        if (distance > 4.3 && distance < 5.1) return seam.clone();
        const panel = Math.floor(x / 3 + 100) + Math.floor(z / 3 + 100);
        return (distance < 4.4 ? pale : dark).clone().multiplyScalar(panel % 2 ? 1 : 1.22);
      },
    };
  },
  wall: (run, look, stuff) => {
    const { at, ground, top, isHigh, out } = run;
    const { trims, columns, balls, globes, sparks, glows } = stuff;
    edging(trims, run, top + 0.24, 0.16, 0.5, 0.5, look.trim);
    edging(glows, run, top - 0.16, 0.12, 0.1, 0.12, light(look, 1));
    if (!isHigh) {
      edging(stuff.walls, run, ground + 0.1, 0.2, 0.55, 1.5, shade(look.walls, 0.6));
      edging(trims, run, ground + 0.92, 0.2, 0.62, 0.14, look.trim);
    }
    const seed = seedOf(run);
    baysOf(run).forEach(({ middle, wide }, bay) => {
      const low = isHigh ? run.bottom + 1.9 : ground + 1;
      const tall = top - low;
      // A slim column with a globe on it stands between one bay and the next.
      if (bay > 0) {
        const along = middle - wide / 2;
        columns.bar(at(along, low, 0.2), at(along, top + 0.1, 0.2), 0.56, 0.56, look.trim);
        columns.bar(at(along, top - 0.5, 0.2), at(along, top - 0.1, 0.2), 0.8, 0.8, look.trim);
      }
      if (tall < 2.4 || wide < 2.5) return;
      const kind = (seed + bay) % 3;
      const y = mix(low, top, 0.55);
      if (kind === 0) {
        // A planet that bulges out of the wall, with a ring round it.
        const size = Math.min(wide * 0.62, tall * 0.56, 4.4);
        const colour = light(look, seed + bay + 2);
        const across = (reach: number, up: number, away: number) =>
          at(middle + reach * size, y + up * size, away);
        balls.bar(
          across(-0.5, -0.16, 0.05),
          across(0.5, 0.16, 0.05),
          size,
          size * 0.5,
          colour,
          out,
        );
        balls.bar(
          across(-0.46, 0, 0.09),
          across(0.42, 0.28, 0.09),
          size * 0.2,
          size * 0.5,
          shade(colour, 0.62),
          out,
        );
        // Its ring is a thin plate that cuts through the middle.
        for (const [reach, deep, paint] of [
          [0.86, 0.62, look.trim],
          [0.7, 0.68, light(look, 0)],
        ] as const) {
          balls.bar(
            across(-reach, -0.27 * reach, 0.1),
            across(reach, 0.27 * reach, 0.1),
            size * 0.09,
            size * deep,
            paint,
            out,
          );
        }
      } else if (kind === 1) {
        // A comet, and the three streaks of its tail.
        const size = Math.min(1.3, tall * 0.2);
        const [hx, hy] = [middle + wide * 0.26, y - tall * 0.12];
        globes.bar(
          at(hx - size / 2, hy, 0.1),
          at(hx + size / 2, hy, 0.1),
          size,
          size * 0.7,
          light(look, 0),
          out,
        );
        for (const [index, long] of [0.62, 0.78, 0.56].entries()) {
          const drop = (index - 1) * size * 0.3;
          glows.bar(
            at(hx - size * 0.2, hy + drop, 0.1),
            at(hx - wide * long, hy + drop + tall * 0.36, 0.1),
            size * (index === 1 ? 0.2 : 0.13),
            0.06,
            light(look, index === 1 ? 2 : 1),
            out,
          );
        }
      } else {
        // Some stars that are joined up with thin lines.
        const stars = Array.from({ length: 5 }, (_, star): [number, number] => [
          middle + wide * (-0.36 + star * 0.18),
          mix(low, top, 0.3 + 0.5 * rough(seed + bay, star)),
        ]);
        stars.forEach(([along, high], star) => {
          const size = 0.3 + rough(star, seed) * 0.26;
          sparks.bar(
            at(along - size / 2, high, 0.12),
            at(along + size / 2, high, 0.12),
            size,
            size * 0.6,
            light(look, 0),
            out,
          );
          const next = stars[star + 1];
          if (next)
            trims.bar(
              at(along, high, 0.05),
              at(next[0], next[1], 0.05),
              0.05,
              0.05,
              look.trim,
              out,
            );
        });
      }
    });
  },
  mouth: (run, rails, look, stuff) => {
    const { at, ground, long } = run;
    const { trims, columns, glows, globes, bulbs, walls } = stuff;
    const middle = long / 2;
    const spring = rails + 0.7;
    // Three rings, each further out than the last, like a telescope.
    arch(walls, run, [middle, spring, 0.25], 2.1, 0.9, 0.5, shade(look.walls, 1.5), 17);
    arch(trims, run, [middle, spring, 0.5], 2.55, 0.3, 0.9, look.trim, 17);
    arch(glows, run, [middle, spring, 0.62], 1.82, 0.12, 0.2, light(look, 0), 17);
    for (const side of [-1, 1]) {
      columns.bar(
        at(middle + side * 2.35, ground - 0.3, 0.55),
        at(middle + side * 2.35, spring + 0.1, 0.55),
        1,
        1,
        look.trim,
      );
      columns.bar(
        at(middle + side * 2.35, spring + 0.1, 0.55),
        at(middle + side * 2.35, spring + 0.35, 0.55),
        1.25,
        1.25,
        light(look, 2),
      );
      globes.bar(
        at(middle + side * 2.35, spring + 0.3, 0.55),
        at(middle + side * 2.35, spring + 1.1, 0.55),
        0.8,
        0.8,
        light(look, 1),
      );
      for (let step = 0; step < 4; step++) {
        const y = mix(ground + 0.4, spring - 0.3, step / 3);
        bulbs.bar(
          at(middle + side * 2.35, y, 1),
          at(middle + side * 2.35, y + 0.16, 1),
          0.16,
          0.16,
          light(look, 0),
        );
      }
    }
  },
  topping: (place, count, look, { columns, globes, trims }) => {
    // Glass domes with a light under them, each on a round base.
    const size = 1.5 + rough(count, 3) * 0.9;
    columns.bar(lift(place, -0.1), lift(place, 0.22), size + 0.5, size + 0.5, look.trim);
    globes.bar(lift(place, -size * 0.36), lift(place, size * 0.5), size, size, light(look, count));
    trims.bar(lift(place, size * 0.45), lift(place, size * 0.45 + 0.7), 0.07, 0.07, look.trim);
  },
};

// -------------------------------------------------------------------------------------------------
// A railway terminus: brick, stone and round-headed windows with a strange light behind them.

const terminus: Manner = {
  trims: 'matte',
  balls: 'matte',
  roof: 'matte',
  shape: ({ roof }) => {
    const slate = new Color(roof);
    return {
      // A steep slope of slates, then a gentle one.
      rise: (distance) =>
        0.3 + 1.3 * Math.min(1, distance / 1.5) + 0.3 * smooth((distance - 1.5) / 4),
      paint: (distance, x, z, steep) => {
        const row = Math.floor(distance / 0.75);
        const patch = 0.86 + rough(Math.floor(x / 0.75), Math.floor(z / 0.75)) * 0.24;
        return slate.clone().multiplyScalar(patch * (steep > 0.4 ? 1.25 : 0.9 + (row % 2) * 0.12));
      },
    };
  },
  wall: (run, look, stuff) => {
    const { at, ground, top, isHigh, out } = run;
    const { trims, walls, glows, columns } = stuff;
    const iron = shade(look.roof, 0.6);
    edging(trims, run, top + 0.2, 0.22, 0.6, 0.36, look.trim);
    edging(trims, run, top - 0.2, 0.12, 0.36, 0.3, shade(look.trim, 0.86));
    if (!isHigh) {
      edging(trims, run, ground + 0.2, 0.18, 0.5, 1.4, shade(look.trim, 0.72));
      edging(trims, run, ground + 0.95, 0.2, 0.56, 0.16, look.trim);
    }
    const low = isHigh ? run.bottom + 1.8 : ground + 1.03;
    const tall = top - 0.4 - low;
    // Small blocks under the edge of the roof, and iron spikes along the top of the slope.
    for (const { middle } of baysOf(run, 0.75)) {
      trims.bar(at(middle, top - 0.02, 0.3), at(middle, top - 0.02, 0.6), 0.26, 0.24, look.trim);
    }
    for (const { middle } of baysOf(run, 3)) {
      if (tall < 1.6) continue;
      const seed = seedOf(run) + Math.round(middle);
      const floors = Math.max(1, Math.floor(tall / 5));
      const each = tall / floors;
      for (let floor = 0; floor < floors; floor++) {
        const wide = 1.24;
        const sill = low + floor * each + Math.min(0.7, each * 0.14);
        const spring = low + (floor + 1) * each - wide / 2 - Math.min(0.85, each * 0.18);
        if (spring < sill) continue;
        const colour = shade(light(look, seed + floor), rough(seed, floor) > 0.3 ? 0.75 : 0.22);
        upright(trims, run, middle, [sill, spring], 0.02, wide + 0.44, 0.16, look.trim);
        plate(columns, run, [middle, spring, 0], wide + 0.44, 0.1, look.trim);
        upright(glows, run, middle, [sill, spring], 0.07, wide, 0.12, colour);
        plate(stuff.discs, run, [middle, spring, 0.03], wide, 0.1, colour);
        // Glazing bars, a keystone and a deep sill.
        upright(trims, run, middle, [sill, spring + wide / 2], 0.15, 0.08, 0.08, iron);
        const bars = Math.max(1, Math.round((spring - sill) / 1.1));
        for (let index = 1; index <= bars; index++) {
          const y = mix(sill, spring, index / bars);
          trims.bar(
            at(middle - wide / 2, y, 0.15),
            at(middle + wide / 2, y, 0.15),
            0.07,
            0.08,
            iron,
            out,
          );
        }
        upright(
          trims,
          run,
          middle,
          [spring + wide / 2 - 0.02, spring + wide / 2 + 0.5],
          0.12,
          0.3,
          0.3,
          look.trim,
        );
        trims.bar(
          at(middle - 1, sill - 0.09, 0.2),
          at(middle + 1, sill - 0.09, 0.2),
          0.2,
          0.42,
          look.trim,
          out,
        );
      }
      if (floors > 1) edging(trims, run, low + each, 0.1, 0.3, 0.26, look.trim);
    }
    baysOf(run).forEach(({ middle, wide }, bay) => {
      if (bay === 0) return;
      const along = middle - wide / 2;
      upright(walls, run, along, [low - 1.4, top - 0.35], 0.16, 0.62, 0.4, shade(look.walls, 1.16));
      upright(trims, run, along, [top - 0.75, top - 0.35], 0.2, 0.8, 0.56, look.trim);
    });
  },
  mouth: (run, rails, look, stuff) => {
    const { at, ground, long, out } = run;
    const { trims, columns, globes, walls, balls, bulbs } = stuff;
    const middle = long / 2;
    const spring = rails + 0.7;
    // A tunnel mouth of cut stone, between two piers with lamps.
    arch(trims, run, [middle, spring, 0.3], 2.12, 0.95, 0.65, look.trim, 15);
    arch(trims, run, [middle, spring, 0.42], 2.72, 0.26, 0.9, shade(look.trim, 0.8), 15);
    upright(trims, run, middle, [spring + 1.6, spring + 3.1], 0.5, 0.62, 1, look.trim);
    for (const side of [-1, 1]) {
      const along = middle + side * 2.55;
      upright(
        trims,
        run,
        along,
        [ground - 0.4, ground + 0.9],
        0.5,
        1.3,
        1.3,
        shade(look.trim, 0.8),
      );
      upright(
        walls,
        run,
        along,
        [ground + 0.9, spring + 1.6],
        0.5,
        1.05,
        1.05,
        shade(look.walls, 1.2),
      );
      upright(trims, run, along, [spring + 1.6, spring + 1.95], 0.5, 1.35, 1.35, look.trim);
      columns.bar(
        at(along, spring + 1.95, 0.5),
        at(along, spring + 2.5, 0.5),
        0.2,
        0.2,
        shade(look.roof, 0.6),
      );
      globes.bar(
        at(along, spring + 2.4, 0.5),
        at(along, spring + 3.1, 0.5),
        0.7,
        0.7,
        light(look, 0),
      );
      upright(
        trims,
        run,
        middle + side * 1.88,
        [ground - 0.2, spring + 0.1],
        0.3,
        0.5,
        0.65,
        look.trim,
      );
    }
    // A clock that has stopped, and a board for the name of a place nobody gets off at.
    const y = spring + 4.3;
    if (y + 1.4 < run.top) {
      plate(columns, run, [middle, y, 0], 2.5, 0.35, look.trim);
      plate(columns, run, [middle, y, 0.3], 2.1, 0.08, '#efe8d2');
      for (let hour = 0; hour < 12; hour++) {
        const angle = (hour / 12) * Math.PI * 2;
        const mark = (radius: number) =>
          at(middle + Math.sin(angle) * radius, y + Math.cos(angle) * radius, 0.4);
        trims.bar(mark(0.76), mark(0.95), 0.09, 0.05, '#22262a', out);
      }
      trims.bar(at(middle, y, 0.42), at(middle + 0.2, y + 0.55, 0.42), 0.1, 0.05, '#22262a', out);
      trims.bar(at(middle, y, 0.45), at(middle - 0.36, y + 0.72, 0.45), 0.07, 0.05, '#22262a', out);
      balls.bar(at(middle, y - 0.1, 0.45), at(middle, y + 0.1, 0.45), 0.2, 0.2, '#22262a');
    }
    for (let index = -2; index <= 2; index++) {
      bulbs.bar(
        at(middle + index * 0.6, spring + 1.35 - Math.abs(index) * 0.12, 0.66),
        at(middle + index * 0.6, spring + 1.53 - Math.abs(index) * 0.12, 0.66),
        0.16,
        0.16,
        light(look, 0),
      );
    }
  },
  topping: (place, count, look, { walls, trims, columns }) => {
    // Brick chimneys with pots, and here and there a glass lantern to let the smoke out.
    const { x, y, z } = place;
    if (count % 3 === 0) {
      for (let pane = -1; pane <= 1; pane += 2) {
        trims.bar(
          { x: x - 1.3, y: y + 0.5, z: z + pane * 0.42 },
          { x: x + 1.3, y: y + 0.5, z: z + pane * 0.42 },
          1.1,
          0.12,
          light(look, 1),
          { x: 0, y: 1, z: pane * 0.9 },
        );
      }
      walls.bar({ x: x - 1.4, y: y + 0.1, z }, { x: x + 1.4, y: y + 0.1, z }, 1.7, 0.4, look.trim);
      return;
    }
    walls.bar(lift(place, -0.2), lift(place, 1.7), 1.3, 0.8, look.walls);
    trims.bar(lift(place, 1.7), lift(place, 1.95), 1.55, 1.05, look.trim);
    for (const shift of [-0.36, 0.36]) {
      const pot = { x: x + shift, y: y + 1.95, z };
      columns.bar(pot, lift(pot, 0.55), 0.36, 0.36, '#a8603f');
    }
  },
};

// -------------------------------------------------------------------------------------------------
// A glacier: a hill of snow on walls of ice, held up by great crystals.

const glacier: Manner = {
  trims: 'wood',
  balls: 'matte',
  roof: 'matte',
  shape: ({ roof, walls }) => {
    const [snow, ice] = [new Color(roof), new Color(walls)];
    const lumps = (x: number, z: number) =>
      Math.sin(x * 0.72 + Math.sin(z * 0.41) * 1.7) * 0.5 + Math.sin(z * 0.63 + x * 0.27) * 0.5;
    return {
      rise: (distance, x, z) =>
        0.35 + Math.sqrt(Math.min(1, distance / 5)) * (1.15 + lumps(x, z) * 0.45),
      paint: (_distance, x, z, steep) =>
        snow
          .clone()
          .lerp(ice, Math.min(0.75, steep * 0.95 + rough(Math.floor(x), Math.floor(z)) * 0.1)),
      isFaceted: true,
    };
  },
  wall: (run, look, stuff) => {
    const { at, ground, top, long, isHigh, bottom } = run;
    const { ice, balls, trims, spikes } = stuff;
    const seed = seedOf(run);
    const low = isHigh ? bottom + 0.5 : ground;
    // Snow hangs over the edge in lumps, with icicles under it.
    baysOf(run, 1.5).forEach(({ middle, wide }, index) => {
      const size = 0.62 + rough(seed, index) * 0.4;
      balls.bar(
        at(middle - wide * 0.72, top + 0.3, 0.12),
        at(middle + wide * 0.72, top + 0.3, 0.12),
        size * 1.3,
        size,
        look.roof,
      );
      for (let icicle = 0; icicle < 3; icicle++) {
        const along = middle + (rough(index, icicle + seed) - 0.5) * wide;
        const drop = 0.4 + rough(icicle, index + seed) ** 2 * 1.7;
        ice.bar(
          at(along, top + 0.2, 0.3),
          at(along, top - drop, 0.24),
          0.26,
          0.26,
          light(look, icicle),
        );
      }
    });
    // Great fangs of ice hang down between them.
    baysOf(run, 3).forEach(({ middle }, index) => {
      const drop = (top - low) * (0.16 + rough(index + 2, seed) * 0.24);
      const size = 0.7 + drop * 0.16;
      ice.bar(
        at(middle + rough(seed, index) - 0.5, top + 0.1, 0.12),
        at(middle, top - drop, 0.1),
        size * 1.5,
        size,
        index % 2 ? light(look, index) : shade(look.walls, 1.1),
        run.out,
      );
    });
    if (isHigh) return;
    // Crystals lean against the wall in clumps, with drifts of snow round their feet.
    baysOf(run, 4.5).forEach(({ middle, wide }, bay) => {
      const tall = top - low;
      for (let index = 0; index < 5; index++) {
        const along = Math.min(
          long - 0.8,
          Math.max(
            0.8,
            middle + (index - 2) * wide * 0.17 + (rough(seed + bay, index) - 0.5) * 0.7,
          ),
        );
        const high = tall * (0.3 + rough(index, seed + bay) * 0.34 + (index === 2 ? 0.2 : 0));
        const size = 0.9 + high * 0.13;
        const lean = (index - 2) * 0.13;
        (index === 1 && bay % 2 === 0 ? spikes : ice).bar(
          at(along, low - 0.5, 0.3),
          at(along + lean * high * 0.4, low + high, 0.14),
          size,
          size,
          index % 3 === 0 ? shade(look.walls, 1.12) : light(look, index),
        );
      }
    });
    baysOf(run, 2.2).forEach(({ middle, wide }, index) => {
      const size = 0.7 + rough(index, seed + 4) * 0.8;
      balls.bar(
        at(middle - wide * 0.7, ground + 0.02, 0.35),
        at(middle + wide * 0.7, ground + 0.02, 0.35),
        size,
        size * 1.3,
        look.roof,
      );
    });
    // Tree trunks hold up the corners between one stretch of ice and the next.
    baysOf(run).forEach(({ middle, wide }, bay) => {
      if (bay === 0) return;
      const along = middle - wide / 2;
      upright(trims, run, along, [low - 0.4, top + 0.1], 0.2, 0.5, 0.5, look.trim);
      trims.bar(
        at(along, top - 1.5, 0.25),
        at(along + 1.1, top - 0.2, 0.25),
        0.28,
        0.28,
        look.trim,
      );
      trims.bar(
        at(along, top - 1.5, 0.25),
        at(along - 1.1, top - 0.2, 0.25),
        0.28,
        0.28,
        look.trim,
      );
    });
  },
  mouth: (run, rails, look, stuff) => {
    const { at, ground, long } = run;
    const { ice, spikes, balls, trims, bulbs } = stuff;
    const middle = long / 2;
    // A mouth of ice, with teeth.
    arch(stuff.walls, run, [middle, rails + 0.7, 0.3], 2.2, 1.1, 0.9, look.walls, 11);
    for (let tooth = 0; tooth < 9; tooth++) {
      const share = tooth / 8;
      const angle = Math.PI * share;
      const point = (radius: number, away: number) =>
        at(middle + Math.cos(angle) * radius, rails + 0.7 + Math.sin(angle) * radius, away);
      ice.bar(
        point(2.4, 0.4),
        point(3.4 + Math.sin(angle) * 1.1 + rough(tooth, 3) * 0.6, 0.7),
        1,
        0.9,
        light(look, tooth),
      );
      // Short ones point inwards at the top, well above the riders.
      if (tooth > 1 && tooth < 7) {
        spikes.bar(point(2.2, 0.75), point(1.72, 0.8), 0.34, 0.34, light(look, tooth + 1));
      }
    }
    for (const side of [-1, 1]) {
      const along = middle + side * 2.2;
      upright(trims, run, along, [ground - 0.4, rails + 1.6], 0.75, 0.55, 0.55, look.trim);
      trims.bar(at(along, rails + 1.5, 0.75), at(along, rails + 1.5, 1.5), 0.2, 0.2, look.trim);
      bulbs.bar(
        at(along, rails + 0.9, 1.4),
        at(along, rails + 1.4, 1.4),
        0.34,
        0.34,
        light(look, 0),
      );
      balls.bar(at(along - 0.9, ground, 0.9), at(along + 0.9, ground, 0.9), 1.3, 1.6, look.roof);
    }
  },
  topping: (place, count, look, { ice, balls }) => {
    // Splinters of ice that have burst up through the snow.
    for (let index = 0; index < 4; index++) {
      const angle = index * 1.9 + count;
      const reach = index === 0 ? 0 : 0.6;
      const high = 1 + rough(count, index) * 1.6;
      const foot = {
        x: place.x + Math.cos(angle) * reach,
        y: place.y - 0.5,
        z: place.z + Math.sin(angle) * reach,
      };
      const tip = {
        x: foot.x + Math.cos(angle) * reach * 0.9,
        y: place.y + high,
        z: foot.z + Math.sin(angle) * reach * 0.9,
      };
      ice.bar(foot, tip, 0.5 + high * 0.18, 0.5 + high * 0.18, light(look, index + count));
    }
    balls.bar({ ...place, x: place.x - 1.1 }, { ...place, x: place.x + 1.1 }, 1.9, 0.7, look.roof);
  },
};

// -------------------------------------------------------------------------------------------------
// An arcade: dark walls crossed by a maze of light, with pictures made of big square dots.

const PICTURES: readonly (readonly string[])[] = [
  ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'],
  ['...#...', '..###..', '#######', '.#####.', '.##.##.', '##...##'],
  ['...#...', '...##..', '######.', '#######', '######.', '...##..', '...#...'],
  ['.#####.', '#..#..#', '#..#..#', '#######', '#.....#', '##...##', '.#####.'],
  ['...#...', '..###..', '.#####.', '#######', '.#####.', '..###..', '...#...'],
];

const arcade: Manner = {
  trims: 'gloss',
  balls: 'gloss',
  roof: 'gloss',
  shape: ({ roof, trim }) => {
    const [dark, line] = [new Color(roof), new Color(trim)];
    return {
      rise: (distance) =>
        0.3 + 0.75 * smooth((distance - 1.5) / 0.75) + 0.6 * smooth((distance - 4.5) / 0.75),
      paint: (distance, x, z) => {
        if ((distance > 1.5 && distance < 2.25) || (distance > 4.5 && distance < 5.25))
          return line.clone();
        const square = Math.floor(x / 1.5 + 200) + Math.floor(z / 1.5 + 200);
        return dark.clone().multiplyScalar(square % 2 ? 1 : 1.5);
      },
    };
  },
  wall: (run, look, stuff) => {
    const { at, ground, top, long, isHigh, bottom, out } = run;
    const { trims, glows, walls } = stuff;
    const seed = seedOf(run);
    // The edge of the roof goes up and down like the lights on a music player.
    baysOf(run, 1.5).forEach(({ middle, wide }, index) => {
      const high = 0.5 + Math.round(rough(seed + index, 7) * 4) * 0.45;
      upright(
        walls,
        run,
        middle,
        [top - 0.05, top + high],
        0,
        wide - 0.06,
        0.5,
        shade(look.walls, 1.5),
      );
      upright(
        glows,
        run,
        middle,
        [top + high, top + high + 0.16],
        0.02,
        wide - 0.06,
        0.58,
        light(look, Math.round(high * 2)),
      );
    });
    edging(trims, run, top - 0.12, 0.14, 0.4, 0.3, look.trim);
    const low = isHigh ? bottom + 1.7 : ground + 1.1;
    if (!isHigh) {
      edging(trims, run, ground + 0.2, 0.2, 0.55, 1.5, shade(look.walls, 0.55));
      edging(glows, run, ground + 1, 0.4, 0.16, 0.12, light(look, 1));
    }
    const tall = top - 0.5 - low;
    if (tall < 1.4) return;
    baysOf(run).forEach(({ middle, wide }, bay) => {
      const isPicture = (seed + bay) % 3 === 1 && wide > 4 && tall > 4;
      if (isPicture) {
        const picture = PICTURES[(seed + bay) % PICTURES.length] as readonly string[];
        const dot = Math.min((wide - 1) / 7, (tall - 0.8) / picture.length, 0.62);
        const y = low + tall / 2 + (picture.length * dot) / 2;
        upright(
          trims,
          run,
          middle,
          [y - picture.length * dot - 0.35, y + 0.35],
          0.06,
          dot * 7 + 0.7,
          0.14,
          shade(look.walls, 0.45),
        );
        picture.forEach((row, line) =>
          [...row].forEach((each, column) => {
            if (each !== '#') return;
            const [along, up] = [middle + (column - 3) * dot, y - (line + 0.5) * dot];
            glows.bar(
              at(along, up - dot * 0.42, 0.16),
              at(along, up + dot * 0.42, 0.16),
              dot * 0.84,
              0.1,
              light(look, Math.floor((seed + bay) / 3)),
              out,
            );
          }),
        );
        return;
      }
      // A path of light that turns corners all the way across.
      const lines = Math.max(1, Math.floor(tall / 1.5));
      const [left, cells] = [middle - wide / 2, 4];
      for (let line = 0; line < lines; line++) {
        const colour = light(look, line + bay + seed);
        const y = (cell: number) =>
          low +
          ((line + 0.25 + 0.5 * Math.round(rough(cell + bay * cells + seed, line))) * tall) / lines;
        for (let cell = 0; cell < cells; cell++) {
          const [a, b] = [
            left + ((cell + 0.1) * wide) / cells,
            left + ((cell + 1.1) * wide) / cells,
          ];
          if (b > long - 0.1) continue;
          glows.bar(at(a, y(cell), 0.1), at(b, y(cell), 0.1), 0.12, 0.1, colour, out);
          if (cell < cells - 1 && y(cell) !== y(cell + 1)) {
            glows.bar(
              at(b, Math.min(y(cell), y(cell + 1)) - 0.06, 0.1),
              at(b, Math.max(y(cell), y(cell + 1)) + 0.06, 0.1),
              0.12,
              0.1,
              colour,
              out,
            );
          }
        }
      }
    });
  },
  mouth: (run, rails, look, stuff) => {
    const { at, ground, long, out } = run;
    const { trims, glows, walls } = stuff;
    const middle = long / 2;
    // Square frames of light, one inside the next, as if the train were going into a screen.
    for (const [index, reach] of [1.75, 2.15, 2.55].entries()) {
      const away = 0.3 + (2 - index) * 0.28;
      const high = rails + 1.05 + reach;
      const foot = ground - 0.2;
      for (const side of [-1, 1]) {
        upright(
          walls,
          run,
          middle + side * reach,
          [foot, high],
          away / 2,
          0.4,
          away,
          shade(look.walls, 1.6 - index * 0.35),
        );
        upright(
          glows,
          run,
          middle + side * reach,
          [foot + 0.5, high],
          away + 0.03,
          0.12,
          0.08,
          light(look, index),
        );
      }
      walls.bar(
        at(middle - reach - 0.2, high, away / 2),
        at(middle + reach + 0.2, high, away / 2),
        0.4,
        away,
        shade(look.walls, 1.6 - index * 0.35),
        out,
      );
      glows.bar(
        at(middle - reach - 0.06, high, away + 0.03),
        at(middle + reach + 0.06, high, away + 0.03),
        0.12,
        0.08,
        light(look, index),
        out,
      );
    }
    // Three arrows point the way in.
    for (let arrow = 0; arrow < 3; arrow++) {
      const y = rails + 4.7 + arrow * 0.75;
      if (y + 0.8 > run.top) return;
      for (const side of [-1, 1]) {
        glows.bar(
          at(middle + side * 1.1, y + 0.6, 0.12),
          at(middle - side * 0.06, y, 0.12),
          0.22,
          0.1,
          light(look, arrow),
          out,
        );
      }
    }
    trims.bar(
      at(middle - 1.4, rails + 3.95, 0.3),
      at(middle + 1.4, rails + 3.95, 0.3),
      0.14,
      0.3,
      look.trim,
      out,
    );
  },
  topping: (place, count, look, { walls, glows }) => {
    // Building blocks of light, as if somebody had left a game half finished.
    const { x, y, z } = place;
    const colour = light(look, count);
    const shape = [[0, 0], [1, 0], [-1, 0], count % 2 ? [0, 1] : [1, 1]] as const;
    for (const [a, b] of shape) {
      const at = { x: x + a * 0.95, y, z: z + b * 0.95 };
      walls.bar(lift(at, -0.1), lift(at, 0.75), 0.9, 0.9, shade(look.walls, 1.5));
      glows.bar(lift(at, 0.75), lift(at, 0.85), 0.8, 0.8, colour);
    }
  },
};

// -------------------------------------------------------------------------------------------------
// A temple: heavy courses of stone, walls that lean in, and steps up to the top.

const temple: Manner = {
  trims: 'matte',
  balls: 'matte',
  roof: 'matte',
  shape: ({ roof, trim }) => {
    const [stone, edge] = [new Color(roof), new Color(trim)];
    return {
      // Three deep steps.
      rise: (distance) =>
        0.35 +
        [1.5, 3, 4.5].reduce((sum, from) => sum + 0.52 * smooth((distance - from + 0.4) / 0.3), 0),
      paint: (distance, x, z) => {
        const isLip = [1.5, 3, 4.5].some((from) => distance > from - 0.4 && distance < from + 0.4);
        const slab = 0.86 + rough(Math.floor(x / 1.5), Math.floor(z / 1.5)) * 0.26;
        return (isLip ? edge : stone).clone().multiplyScalar(slab);
      },
    };
  },
  wall: (run, look, stuff) => {
    const { at, ground, top, isHigh, bottom, out } = run;
    const { trims, walls, glows, columns, bulbs } = stuff;
    const seed = seedOf(run);
    const low = isHigh ? bottom + 1.9 : ground;
    const dark = shade(look.walls, 0.5);
    // A broad overhanging lip, with a row of blocks under it.
    edging(trims, run, top + 0.22, 0.26, 0.8, 0.44, look.trim);
    edging(trims, run, top - 0.16, 0.14, 0.44, 0.34, shade(look.trim, 0.85));
    for (const { middle } of baysOf(run, 1)) {
      upright(
        trims,
        run,
        middle,
        [top - 0.75, top - 0.3],
        0.12,
        0.44,
        0.34,
        shade(look.trim, 0.92),
      );
    }
    if (!isHigh) {
      edging(walls, run, ground + 0.15, 0.4, 0.95, 1.3, shade(look.walls, 0.8));
      edging(walls, run, ground + 1.1, 0.24, 0.6, 0.6, shade(look.walls, 0.92));
    }
    // Joints between the courses.
    for (let y = low + 2; y < top - 1; y += 1.1) edging(walls, run, y, 0.01, 0.04, 0.07, dark);
    baysOf(run).forEach(({ middle, wide }, bay) => {
      const tall = top - low;
      if (bay > 0) {
        // A buttress that gets thinner as it goes up.
        const along = middle - wide / 2;
        const from = isHigh ? low : low - 0.4;
        for (const [share, size] of [
          [0.42, 1.5],
          [0.72, 1.2],
          [1, 0.9],
        ] as const) {
          upright(
            walls,
            run,
            along,
            [from, mix(low, top - 0.8, share)],
            size * 0.24,
            size,
            size * 0.48,
            shade(look.walls, 1.12),
          );
        }
      }
      if (tall < 4.5 || wide < 3) return;
      const [foot, wide1] = [ground + 1.5, Math.min(1.9, wide * 0.4)];
      const spring = Math.min(top - 2.4, foot + Math.max(1.6, tall * 0.34));
      if ((seed + bay) % 2 === 0) {
        // A niche with a pillar on each side and a lantern that never goes out.
        upright(trims, run, middle, [foot, spring], 0.02, wide1, 0.1, '#15110d');
        plate(columns, run, [middle, spring, 0], wide1, 0.07, '#15110d');
        arch(trims, run, [middle, spring, 0.16], wide1 / 2 + 0.16, 0.36, 0.4, look.trim, 9);
        for (const side of [-1, 1]) {
          const along = middle + side * (wide1 / 2 + 0.2);
          columns.bar(at(along, foot, 0.24), at(along, spring, 0.24), 0.36, 0.36, look.trim);
          upright(trims, run, along, [spring - 0.24, spring + 0.02], 0.24, 0.52, 0.52, look.trim);
          upright(trims, run, along, [foot - 0.1, foot + 0.16], 0.24, 0.52, 0.52, look.trim);
        }
        trims.bar(
          at(middle - wide1 / 2 - 0.5, foot - 0.14, 0.32),
          at(middle + wide1 / 2 + 0.5, foot - 0.14, 0.32),
          0.24,
          0.64,
          look.trim,
          out,
        );
        columns.bar(
          at(middle, foot, 0.32),
          at(middle, foot + 0.5, 0.32),
          0.4,
          0.4,
          shade(look.trim, 0.7),
        );
        bulbs.bar(
          at(middle, foot + 0.5, 0.32),
          at(middle, foot + 0.95, 0.32),
          0.34,
          0.34,
          light(look, 0),
        );
      } else {
        // Signs cut into the stone in an alphabet that nobody can read.
        const size = Math.min(0.9, wide / 5);
        for (let letter = 0; letter < 8; letter++) {
          const [cx, cy] = [
            middle + ((letter % 4) - 1.5) * size * 1.15,
            spring - Math.floor(letter / 4) * size * 1.4,
          ];
          for (let stroke = 0; stroke < 3; stroke++) {
            const pick = rough(seed + letter * 3 + bay, stroke);
            const isFlat = pick > 0.5;
            const shift = (Math.floor(pick * 6) % 3) - 1;
            const [dx, dy] = isFlat ? [size * 0.34, 0] : [0, size * 0.42];
            const [ox, oy] = isFlat ? [0, shift * size * 0.4] : [shift * size * 0.32, 0];
            glows.bar(
              at(cx + ox - dx, cy + oy - dy, 0.03),
              at(cx + ox + dx, cy + oy + dy, 0.03),
              0.09,
              0.05,
              shade(light(look, letter), 0.6),
              out,
            );
          }
        }
        upright(
          trims,
          run,
          middle,
          [spring - size * 2.4, spring - size * 2.2],
          0.05,
          size * 5,
          0.12,
          look.trim,
        );
        upright(
          trims,
          run,
          middle,
          [spring + size * 0.8, spring + size],
          0.05,
          size * 5,
          0.12,
          look.trim,
        );
      }
    });
  },
  mouth: (run, rails, look, stuff) => {
    const { at, ground, long, out } = run;
    const { trims, walls, columns, bulbs, glows } = stuff;
    const middle = long / 2;
    const spring = rails + 0.7;
    arch(trims, run, [middle, spring, 0.35], 2.15, 1, 0.8, look.trim, 11);
    upright(
      trims,
      run,
      middle,
      [spring + 1.55, spring + 3],
      0.55,
      0.8,
      1.2,
      shade(look.trim, 1.12),
    );
    for (const side of [-1, 1]) {
      // Pylons, wider at the foot than at the top.
      const along = middle + side * 2.75;
      const high = Math.min(run.top + 1, spring + 4.4);
      for (const [share, size] of [
        [0.3, 1.9],
        [0.65, 1.65],
        [1, 1.4],
      ] as const) {
        upright(
          walls,
          run,
          along,
          [ground - 0.4, mix(ground, high, share)],
          0.55,
          size,
          size,
          shade(look.walls, 1.15),
        );
      }
      upright(trims, run, along, [high, high + 0.4], 0.55, 1.75, 1.75, look.trim);
      upright(
        trims,
        run,
        middle + side * 1.88,
        [ground - 0.2, spring + 0.1],
        0.35,
        0.55,
        0.8,
        look.trim,
      );
      columns.bar(
        at(along, high + 0.4, 0.55),
        at(along, high + 0.75, 0.55),
        1,
        1,
        shade(look.trim, 0.6),
      );
      bulbs.bar(
        at(along, high + 0.7, 0.55),
        at(along, high + 1.35, 0.55),
        0.6,
        0.6,
        light(look, 0),
      );
      for (let sign = 0; sign < 3; sign++) {
        const y = mix(ground + 1.6, spring + 1.5, sign / 2);
        glows.bar(at(along - 0.3, y, 1.4), at(along + 0.3, y, 1.4), 0.1, 0.12, light(look, 1), out);
        glows.bar(
          at(along, y - 0.34, 1.4),
          at(along, y + 0.34, 1.4),
          0.1,
          0.1,
          light(look, 1),
          out,
        );
      }
    }
  },
  topping: (place, count, look, { walls, trims, columns }) => {
    // Small shrines and broken pillars.
    if (count % 2) {
      for (const [size, y] of [
        [1.9, 0.3],
        [1.4, 0.9],
        [0.9, 1.5],
      ] as const) {
        walls.bar(lift(place, y - 0.5), lift(place, y + 0.1), size, size, shade(look.walls, 1.1));
      }
      trims.bar(lift(place, 1.6), lift(place, 1.8), 1.2, 1.2, look.trim);
      return;
    }
    const high = 0.8 + rough(count, 2) * 1.2;
    trims.bar(lift(place, -0.2), lift(place, 0.25), 1.3, 1.3, look.trim);
    columns.bar(lift(place, 0.2), lift(place, high), 0.8, 0.8, look.trim);
  },
};

const MANNERS: Readonly<Record<Outside, Manner>> = {
  observatory,
  terminus,
  glacier,
  arcade,
  temple,
};
const USUAL: Readonly<Record<ShedLook['inside'], Outside>> = {
  stars: 'observatory',
  neon: 'arcade',
  lanterns: 'temple',
  ice: 'glacier',
};
export const outsideOf = ({ outside, inside }: ShedLook): Outside => outside ?? USUAL[inside];
export const mannerOf = (look: ShedLook): Manner => MANNERS[outsideOf(look)];
export { bulbsAlong };
