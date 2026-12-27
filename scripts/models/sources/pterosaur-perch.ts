import { ConeGeometry, CylinderGeometry, SphereGeometry } from 'three';
import { PAINT, bar, bulb, sheet, tube } from '../kit/fairground.ts';
import {
  TURN,
  around,
  bulbRing,
  bush,
  leafBlade,
  plot,
  round,
  shadedApart,
  stairs,
} from '../kit/machines.ts';
import type { Point } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { clump, spread, sweep } from '../kit/plants.ts';
import { ball, blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';
import type { Form } from '../kit/sculpt.ts';

/** As in the Ride's definition: the ground under the cars, the hinges, and an arm's length. */
const FLOOR = 0.3;
const HUB = { radius: 1.3, height: 2.1 };
const ARM = 4;
const BONE = '#efe3c6';
const LAVA = '#ff6414';

const ROCKS = ['#6b574b', '#7a6557', '#5b4a41'] as const;
/** Layers of rock, a little uneven. */
const rock = (x: number, y: number, z: number): string =>
  ROCKS[
    Math.abs(Math.floor(y * 2.3 + Math.sin(x * 2.1) * 0.5 + Math.cos(z * 1.7) * 0.5)) % 3
  ] as string;

/** Rough stone: any shape, with bumps on it. */
const rough =
  (form: Form, size: number): Form =>
  (x, y, z) =>
    form(x, y, z) +
    size * Math.sin(x * 3.1 + z * 1.3) * Math.sin(y * 3.7 + 0.7) +
    size * 0.6 * Math.sin(z * 4.9 + x * 0.8) * Math.cos(y * 2.3 + x * 4.1);

/** A palm-like fern, of the sort that dinosaurs would have known. */
function cycad(part: Part, at: Point, size: number, detail: Detail): void {
  part.add('wood', new CylinderGeometry(0.17, 0.27, 0.9, pick(detail, 12, 8, 5), 3), {
    at: [at[0], at[1] + 0.45 * size, at[2]],
    size,
    colour: '#6f5236',
  });
  if (detail < 2) {
    for (let band = 0; band < 5; band++) {
      part.add('wood', new ConeGeometry(0.27 - band * 0.018, 0.16, 9, 1, true), {
        at: [at[0], at[1] + (0.12 + band * 0.18) * size, at[2]],
        turn: [Math.PI, band, 0],
        size,
        colour: '#866544',
      });
    }
  }
  around(pick(detail, 10, 7, 5), (angle, index) => {
    leafBlade(
      part,
      {
        long: 1.35,
        wide: 0.36,
        rise: 0.75,
        droop: 0.95,
        colour: index % 2 ? '#4f8f3c' : '#5fa348',
        vein: '#9cc66b',
      },
      detail === 0 ? 1 : 2,
      { at: [at[0], at[1] + 0.86 * size, at[2]], turn: [0, angle + index * 0.2, 0], size },
    );
  });
}

/** Wide wings and a crested head, for the mother on her nest. */
function mother(detail: Detail): Part {
  const part = new Part();
  part.join(pterosaurBody({ skin: '#b5543c', belly: '#f0c79a', crest: '#f2b632' }, detail), {
    at: [0, -0.35, 0],
  });
  for (const side of [-1, 1]) {
    part.join(wing(side, { skin: '#b5543c', web: '#e58f56' }, detail), {
      at: [side * 0.2, 0.39, -0.55],
      turn: [0, side * 0.25, side * 0.5],
      size: 1.15,
    });
  }
  return part;
}

function volcano(part: Part, detail: Detail): void {
  const cell = pick(detail, 0.12, 0.2, 0.42);
  // The foot, which the arms pass over.
  const foot = rough(
    blend(
      0.3,
      (x, y, z) =>
        Math.max(Math.hypot(x, z) - (1.75 - (y - FLOOR) * 0.62), y - 1.35, FLOOR - 0.2 - y),
      ...Array.from({ length: 6 }, (_, index) =>
        ball(round((index / 6) * TURN + 0.3, 1.45, FLOOR + 0.1), 0.42 + (index % 2) * 0.12),
      ),
    ),
    0.05,
  );
  part.add('matte', sculpt(foot, [-2.3, 0.05, -2.3], [2.3, 1.8, 2.3], cell, rock));
  // The peak, above them. It is narrow where the arms fold up beside it.
  const peak = rough(
    blend(
      0.25,
      (x, y, z) => {
        const radius = y < 4.2 ? 0.86 + (y - 2.6) * 0.09 : 1.0 + (y - 4.2) * 0.42;
        return Math.max(Math.hypot(x, z) - radius, y - 6.2, 2.35 - y);
      },
      ...Array.from({ length: 7 }, (_, index) => {
        const angle = (index / 7) * TURN;
        return limb(round(angle, 0.7, 3.2 + (index % 3) * 0.4), round(angle, 1.55, 6.0), 0.2, 0.34);
      }),
    ),
    0.06,
  );
  part.add('matte', sculpt(peak, [-2.4, 2.2, -2.4], [2.4, 6.9, 2.4], cell, rock));
  part.add('metal', new CylinderGeometry(0.72, 0.72, 1.6, pick(detail, 24, 12, 7)), {
    at: [0, 1.9, 0],
    colour: PAINT.iron,
  });
  // Glowing lava runs down the clefts.
  for (const [angle, top, bottom, size] of [
    [0.35, 6.3, 3.2, 0.13],
    [2.2, 6.3, 3.6, 0.12],
    [3.9, 6.3, 3.0, 0.14],
    [5.3, 6.3, 4.0, 0.11],
  ] as const) {
    const path = Array.from({ length: 9 }, (_, index): Point => {
      const y = top + ((bottom - top) * index) / 8;
      const radius = y < 4.2 ? 0.93 + (y - 2.6) * 0.09 : 1.08 + (y - 4.2) * 0.42;
      return round(angle + Math.sin(index * 1.3) * 0.09, radius, y);
    });
    part.add(
      'gloss',
      sweep({
        path,
        rows: pick(detail, 26, 12, 5),
        sides: pick(detail, 8, 6, 4),
        radius: (along) => size * (1.1 - along * 0.55),
      }),
      { colour: LAVA },
    );
  }
  for (const [angle, reach] of [
    [0.9, 2.6],
    [3.0, 2.8],
    [5.0, 2.5],
  ] as const) {
    part.add('gloss', new SphereGeometry(0.5, pick(detail, 16, 9, 6), pick(detail, 8, 5, 3)), {
      at: round(angle, reach, FLOOR + 0.01),
      size: [1.2, 0.12, 0.8],
      colour: LAVA,
    });
  }
  // The nest, woven from branches, with three eggs.
  const rings = pick(detail, 34, 16, 6);
  for (let index = 0; index < rings; index++) {
    const angle = index * 2.4;
    const [radius, y] = [1.35 + spread(-0.18, 0.2), 6.35 + spread(-0.05, 0.4)];
    const twig = Array.from({ length: 4 }, (_, step) =>
      round(angle + step * 0.42, radius + spread(-0.1, 0.1), y + spread(-0.08, 0.1)),
    );
    part.add('wood', tube(twig, 0.055, detail === 0 ? 1 : 2), { colour: '#8a6a45', vary: 0.2 });
  }
  part.add('wood', new CylinderGeometry(1.35, 1.1, 0.25, pick(detail, 24, 14, 8)), {
    at: [0, 6.35, 0],
    colour: '#6f5236',
  });
  for (const [x, z, colour] of [
    [0.72, 0.62, '#f3e7cf'],
    [-0.7, 0.68, '#dfe9e2'],
    [0.05, 1.0, '#f0dcc0'],
  ] as const) {
    part.add('gloss', new SphereGeometry(0.24, pick(detail, 16, 9, 6), pick(detail, 12, 7, 4)), {
      at: [x, 6.72, z],
      size: [1, 1.35, 1],
      colour: (px, py, pz) =>
        Math.sin(px * 23) * Math.sin(py * 19) * Math.sin(pz * 21) > 0.35 ? '#a98a66' : colour,
    });
  }
  part.join(mother(detail), { at: [0, 6.85, -0.25], turn: [-0.3, Math.PI - 0.45, 0], size: 1.25 });
  bulbRing(part, 1.62, 6.2, 22, 0.06, detail);
}

function base(detail: Detail): Part {
  const part = new Part();
  plot(
    part,
    { width: 5, depth: 5, doors: [-3, 3], paving: '#8a9a5b', edge: '#c9b48c', paths: 0.9 },
    detail,
  );
  // Trodden earth, with a rim of stones and three-toed footprints.
  part.add('matte', new CylinderGeometry(6.7, 6.8, FLOOR, pick(detail, 64, 32, 14)), {
    at: [0, FLOOR / 2, 0],
    colour: '#b08e62',
  });
  if (detail < 2) {
    around(detail === 0 ? 58 : 30, (angle, index) => {
      const [x, , z] = round(angle, 6.74, 0);
      if (z > 6 && Math.abs(Math.abs(x) - 3) < 1) return;
      part.add('matte', new SphereGeometry(0.26, detail === 0 ? 8 : 5, detail === 0 ? 6 : 4), {
        at: [x, 0.2 + (index % 3) * 0.03, z],
        turn: [index, angle, 0],
        size: [1.45, 0.85 + (index % 4) * 0.12, 1],
        colour: index % 2 ? '#8b7a68' : '#a3927d',
        vary: 0.1,
      });
    });
    for (let index = 0; index < 9; index++) {
      const angle = index * 0.33 + 5.2;
      const [x, , z] = round(angle, 3.6 + (index % 2) * 0.55, 0);
      for (const toe of [-0.45, 0, 0.45]) {
        part.add('matte', new SphereGeometry(0.16, 7, 4), {
          at: [
            x + Math.sin(angle + Math.PI / 2 + toe) * 0.2,
            FLOOR,
            z + Math.cos(angle + Math.PI / 2 + toe) * 0.2,
          ],
          turn: [0, angle + Math.PI / 2 + toe, 0],
          size: [0.5, 0.08, 1.5],
          colour: '#8b6c47',
        });
      }
    }
  }
  volcano(part, detail);
  for (const x of [-3, 3]) {
    stairs(part, { x, front: 7.0, back: 6.2, top: FLOOR, width: 1.6 }, PAINT.oak, detail);
  }
  cycad(part, [-6.35, 0.08, -6.3], 1.5, detail);
  cycad(part, [6.4, 0.08, -6.2], 1.7, detail);
  cycad(part, [6.5, 0.08, 6.0], 1.0, detail);
  cycad(part, [-6.6, 0.08, 5.0], 1.1, detail);
  bush(part, [-5.2, 0.05, -6.7], 0.75, '#4c7f39', detail);
  bush(part, [6.8, 0.05, -4.7], 0.75, '#4c7f39', detail, '#e5683c');
  // Boulders, and the ribs of something enormous.
  for (const [x, z, size] of [
    [5.2, -6.7, 0.75],
    [-6.7, -4.7, 0.65],
    [5.6, 6.7, 0.5],
  ] as const) {
    part.add(
      'matte',
      clump([size, size * 0.75, size * 0.9], pick(detail, 14, 9, 6), pick(detail, 10, 6, 4), 0.2),
      { at: [x, size * 0.4, z], colour: '#7f6c5c' },
    );
  }
  for (let rib = 0; rib < 4; rib++) {
    for (const side of [-1, 1]) {
      part.add(
        'gloss',
        tube(
          [
            [-6.0 + side * 0.1, 0.12, 6.6],
            [-6.0 + side * 0.55, 0.45, 6.6],
            [-6.0 + side * 0.62, 0.95, 6.6],
            [-6.0 + side * 0.2, 1.35 - rib * 0.1, 6.6],
          ].map(([x, y, z]) => [x as number, y, (z as number) - rib * 0.42] as Point),
          0.05,
          detail,
        ),
        { colour: BONE },
      );
    }
  }
  return part;
}

function hub(detail: Detail): Part {
  const part = new Part();
  const stones = pick(detail, 16, 16, 8);
  part.add('metal', new CylinderGeometry(1.05, 1.05, 0.5, pick(detail, 32, 16, 8)), {
    at: [0, HUB.height, 0],
    colour: PAINT.iron,
  });
  around(stones, (angle, index) => {
    if (index % (stones / 8) === 0) return;
    part.add(
      'matte',
      clump([0.3, 0.33, 0.24], pick(detail, 10, 7, 5), pick(detail, 8, 5, 3), 0.16),
      {
        at: round(angle, 1.1, HUB.height),
        turn: [0, angle, 0],
        colour: ROCKS[index % 3] as string,
      },
    );
  });
  around(8, (angle) => {
    for (const side of [-1, 1]) {
      part.add('gloss', new SphereGeometry(0.15, pick(detail, 12, 8, 5), pick(detail, 8, 5, 4)), {
        at: [
          Math.sin(angle) * HUB.radius + Math.cos(angle) * side * 0.27,
          HUB.height,
          Math.cos(angle) * HUB.radius - Math.sin(angle) * side * 0.27,
        ],
        colour: BONE,
      });
    }
  });
  bulbRing(part, 1.18, HUB.height + 0.33, 24, 0.05, detail);
  return part;
}

/** The arms are giant bones, with a knuckle at each end. */
function arm(detail: Detail): Part {
  const part = new Part();
  part.add(
    'gloss',
    sweep({
      path: [
        [0, 0, 0.05],
        [0, 0.03, -ARM * 0.3],
        [0, 0.02, -ARM * 0.65],
        [0, 0, -ARM],
      ],
      rows: pick(detail, 26, 12, 4),
      sides: pick(detail, 14, 8, 5),
      radius: (along) => 0.085 + 0.055 * Math.abs(along * 2 - 1) ** 3,
    }),
    { colour: BONE },
  );
  for (const z of [0, -ARM]) {
    for (const side of [-1, 1]) {
      part.add('gloss', new SphereGeometry(0.15, pick(detail, 14, 8, 5), pick(detail, 10, 6, 4)), {
        at: [side * 0.085, 0, z],
        colour: BONE,
      });
    }
  }
  if (detail === 2) return part;
  // Creepers wind round it, with small lights among the leaves.
  const vine = Array.from({ length: 26 }, (_, index): Point => {
    const along = index / 25;
    const [x, , y] = round(along * TURN * 3.5, 0.13, 0);
    return [x, y + 0.02, -0.35 - along * (ARM - 0.8)];
  });
  part.add('leaf', tube(vine, 0.022, 2), { colour: '#4f8f3c' });
  vine.forEach(([x, y, z], index) => {
    if (index % 3 === 1) {
      part.add('leaf', new SphereGeometry(0.09, 7, 5), {
        at: [x * 1.25, y * 1.25, z],
        size: [1, 0.35, 1.5],
        colour: '#5fa348',
      });
    } else if (index % 3 === 2 && detail === 0) bulb(part, [x * 1.2, y * 1.2, z], 0.032, 1);
  });
  return part;
}

interface Hide {
  readonly skin: string;
  readonly belly: string;
  readonly crest: string;
}

/** A pterosaur without its wings, facing -Z. Riders sit on its back at a height of about 1. */
function pterosaurBody({ skin, belly, crest }: Hide, detail: Detail): Part {
  const part = new Part();
  const form = blend(
    0.12,
    limb([0, 0.66, -0.5], [0, 0.68, 0.85], 0.29, 0.25),
    egg([0, 0.62, -0.3], [0.32, 0.33, 0.45]),
    limb([0, 0.74, -0.66], [0, 1.08, -0.92], 0.17, 0.095),
    egg([0, 1.21, -1.0], [0.125, 0.13, 0.17]),
    // A long, pointed beak, with its two halves a little apart.
    limb([0, 1.22, -1.05], [0, 1.13, -1.52], 0.09, 0.016),
    limb([0, 1.13, -1.05], [0, 1.05, -1.44], 0.055, 0.014),
    limb([0, 0.7, 0.95], [0, 0.78, 1.42], 0.15, 0.03),
    mirrored(limb([0.2, 0.55, 0.7], [0.27, 0.34, 0.95], 0.1, 0.05)),
  );
  part.add(
    'gloss',
    sculpt(
      form,
      [-0.45, 0.2, -1.6],
      [0.45, 1.5, 1.5],
      pick(detail, 0.045, 0.075, 0.14),
      (x, y, z) => {
        if (z < -1.12) return '#eab565';
        if (y < 0.56 || (z < -0.68 && y < 1.02 && z > -0.98 && z < -0.72 - (y - 0.74) * 0.6))
          return belly;
        return Math.sin(z * 11) * Math.cos(x * 9) > 0.55 ? crest : skin;
      },
    ),
  );
  // The crest sweeps back from its head.
  part.add(
    'gloss',
    sculpt(
      blend(
        0.04,
        limb([0, 1.27, -1.05], [0, 1.72, -0.5], 0.07, 0.014),
        limb([0, 1.27, -1.0], [0, 1.45, -0.72], 0.07, 0.03),
      ),
      [-0.12, 1.15, -1.15],
      [0.12, 1.78, -0.42],
      pick(detail, 0.035, 0.06, 0.1),
      () => crest,
    ),
  );
  if (detail === 2) return part;
  for (const side of [-1, 1]) {
    part.add('gloss', new SphereGeometry(0.058, 12, 9), {
      at: [side * 0.118, 1.3, -1.06],
      colour: PAINT.white,
    });
    part.add('gloss', new SphereGeometry(0.033, 10, 7), {
      at: [side * 0.152, 1.305, -1.085],
      colour: '#17130f',
    });
  }
  return part;
}

/** One wing, from the shoulder. The skin is stretched back from a long finger, clear of knees. */
function wing(side: number, { skin, web }: { skin: string; web: string }, detail: Detail): Part {
  const part = new Part();
  const lift = (x: number) => x * 0.14 + 0.05 * Math.sin(x * 2.4);
  const bone: Point[] = [
    [0, 0, 0],
    [0.42, lift(0.42) + 0.02, -0.16],
    [0.8, lift(0.8) + 0.02, -0.02],
    [1.12, lift(1.12), 0.5],
  ];
  const flip = ([x, y, z]: Point): Point => [x * side, y, z];
  part.add('gloss', tube(bone.map(flip), 0.05, detail), { colour: skin });
  const lead = (u: number): readonly [number, number] => {
    const place = u * 3;
    const index = Math.min(2, Math.floor(place));
    const [a, b] = [bone[index] as Point, bone[index + 1] as Point];
    const share = place - index;
    return [a[0] + (b[0] - a[0]) * share, a[2] + (b[2] - a[2]) * share];
  };
  // The back edge of the skin keeps outside the riders' legs until it is behind them.
  const trail = (u: number): readonly [number, number] => {
    const scallop = Math.abs(Math.sin(u * Math.PI * 3)) * 0.1;
    if (u < 0.34) return [0.05 + u * 1.38, -0.02 + u * 0.35];
    const share = (u - 0.34) / 0.66;
    return [0.52 + share * 0.6, 0.1 + Math.sin(share * Math.PI) * 0.8 + share * 0.42 - scallop];
  };
  for (const back of [false, true]) {
    part.add(
      'cloth',
      sheet(
        pick(detail, 24, 12, 5),
        pick(detail, 6, 3, 1),
        (u, v) => {
          const [ax, az] = lead(u);
          const [bx, bz] = trail(u);
          const x = ax + (bx - ax) * v;
          return [
            x * side,
            lift(x) - Math.sin(v * Math.PI) * 0.03 + (back ? -0.006 : 0.006),
            az + (bz - az) * v,
          ];
        },
        back === side > 0,
      ),
      { colour: (_, __, z) => (z > 0.62 ? skin : web) },
    );
  }
  if (detail < 2) {
    for (const u of [0.55, 0.75]) {
      const [x, z] = trail(u);
      part.add(
        'gloss',
        tube(
          [
            flip([0.6, lift(0.6) + 0.02, -0.08]),
            flip([(0.6 + x) / 2, lift((0.6 + x) / 2) + 0.02, z * 0.45]),
            flip([x, lift(x) + 0.01, z]),
          ],
          0.018,
          1,
        ),
        { colour: skin },
      );
    }
    for (const claw of [-0.05, 0.02, 0.09]) {
      part.add('gloss', new ConeGeometry(0.018, 0.1, 6), {
        at: flip([0.44 + claw, lift(0.44) + 0.02, -0.23]),
        turn: [-Math.PI / 2, 0, 0],
        colour: BONE,
      });
    }
  }
  return part;
}

function car(hide: Hide, detail: Detail): Part {
  const part = pterosaurBody(hide, detail);
  bar(part, 'metal', [0, 0, 0], [0, 0.42, 0.1], 0.07, PAINT.iron, detail);
  for (const z of [0, 0.72]) {
    // A leather saddle on a woven blanket, with a post to hold.
    part.add(
      'cloth',
      new CylinderGeometry(0.305, 0.31, 0.5, pick(detail, 20, 10, 6), 1, true, -1.25, 2.5),
      {
        at: [0, 0.68, z + 0.02],
        turn: [Math.PI / 2, 0, Math.PI],
        colour: hide.crest,
      },
    );
    part.add(
      'gloss',
      sculpt(
        blend(
          0.05,
          egg([0, 0.95, z + 0.02], [0.2, 0.06, 0.25]),
          limb([-0.12, 1.06, z + 0.26], [0.12, 1.06, z + 0.26], 0.045),
          limb([-0.04, 1.03, z - 0.2], [0.04, 1.03, z - 0.2], 0.04),
        ),
        [-0.3, 0.82, z - 0.34],
        [0.3, 1.18, z + 0.4],
        pick(detail, 0.04, 0.06, 0.12),
        () => '#7a4a28',
      ),
    );
    bar(part, 'gold', [0, 0.95, z - 0.36], [0, 1.4, z - 0.38], 0.022, PAINT.brass, detail);
    if (detail === 2) continue;
    bar(part, 'gold', [-0.13, 1.4, z - 0.38], [0.13, 1.4, z - 0.38], 0.022, PAINT.brass, detail);
    for (const side of [-1, 1]) {
      bar(
        part,
        'gold',
        [side * 0.29, 0.86, z - 0.06],
        [side * 0.32, 0.56, z - 0.1],
        0.01,
        PAINT.brass,
        2,
      );
      bar(
        part,
        'gold',
        [side * 0.25, 0.54, z - 0.12],
        [side * 0.38, 0.54, z - 0.12],
        0.016,
        PAINT.brass,
        2,
      );
    }
  }
  return part;
}

const HIDES: readonly Hide[] = [
  { skin: '#4f8f86', belly: '#d9e6c8', crest: '#f0913a' },
  { skin: '#8a5fa3', belly: '#ead7ea', crest: '#f2c23c' },
  { skin: '#7f9a44', belly: '#efe6b8', crest: '#d9483b' },
];

export default shadedApart((detail) => ({
  static: base(detail),
  hub: hub(detail),
  arm: arm(detail),
  ...Object.fromEntries(HIDES.map((hide, index) => [`car-${index}`, car(hide, detail)])),
  'wing-left': wing(-1, { skin: '#c9713c', web: '#f0b878' }, detail),
  'wing-right': wing(1, { skin: '#c9713c', web: '#f0b878' }, detail),
})) satisfies ModelSource;
