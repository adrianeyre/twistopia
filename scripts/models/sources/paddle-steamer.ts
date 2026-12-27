import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import steamship from '../../../src/simulation/content/rides/paddle-steamer.json' with { type: 'json' };
import { cutout, polygon, soft } from '../kit/buildings.ts';
import {
  PAINT,
  bar,
  barrel,
  bulb,
  finial,
  flag,
  lathe,
  planks,
  rounded,
  sheet,
  tube,
} from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { gable, platform } from '../kit/rustic.ts';
import { blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';
import {
  LYING,
  bunting,
  eyes,
  frontage,
  gunwale,
  helm,
  hem,
  hullOf,
  lamp,
  oblong,
  pane,
  posy,
  rushes,
  seat,
  shadeTree,
  sign,
  sinew,
} from '../kit/waterways-rides.ts';
import type { Hull, Point } from '../kit/waterways-rides.ts';

const [WAY_IN, WAY_OUT] = [-7.5, 7.5];
/** The canal runs along X. Its water is half a metre above the grass. */
const LINE_Z = -6;
const BANK = LINE_Z + steamship.motion.track.halfWidth;
const QUAY = 1.0;
const [RED, CREAM, NAVY] = ['#b32d30', '#fbf3df', '#1f3a56'];
const GOLD = PAINT.gold;
/** The two decks and the roof, from the top of the water. */
const [LOWER, UPPER, ROOF] = [0.62, 2.7, 4.72];
const WHEEL = { x: 1.13, y: 0.62, z: 0.35, radius: 0.92 } as const;

/** One tall funnel with a crown of gilded leaves. */
function funnel(part: Part, x: number, detail: Detail): void {
  const sides = pick(detail, 26, 14, 8);
  const [z, top] = [-2.35, 6.1];
  part.add('gloss', new CylinderGeometry(0.17, 0.19, top - LOWER, sides), {
    at: [x, (top + LOWER) / 2, z],
    colour: '#23262b',
  });
  for (const y of [UPPER + 0.35, 4.95, 5.4]) {
    part.add('gloss', new CylinderGeometry(0.205, 0.205, 0.14, sides), {
      at: [x, y, z],
      colour: RED,
    });
    part.add('gold', new TorusGeometry(0.205, 0.018, 4, sides), {
      at: [x, y + 0.08, z],
      turn: LYING,
      colour: GOLD,
    });
  }
  const leaves = pick(detail, 12, 8, 0);
  const crown = polygon([
    [-0.07, 0],
    [0.07, 0],
    [0.1, 0.16],
    [0, 0.34],
    [-0.1, 0.16],
  ]);
  for (let leaf = 0; leaf < leaves; leaf++) {
    const own = new Part();
    own.add('gold', cutout(crown, 0.025, detail), { turn: [0.5, 0, 0], colour: GOLD });
    const angle = (leaf / leaves) * Math.PI * 2;
    part.join(own, {
      at: [x + Math.sin(angle) * 0.17, top - 0.12, z + Math.cos(angle) * 0.17],
      turn: [0, angle, 0],
    });
  }
  if (detail === 2) {
    part.add('gold', new CylinderGeometry(0.3, 0.18, 0.3, 8, 1, true), {
      at: [x, top + 0.02, z],
      colour: GOLD,
    });
  }
}

/** Railings round part of a deck, with crossed bars like lace. */
function lace(part: Part, line: readonly Point[], high: number, detail: Detail): void {
  part.add(
    'gloss',
    tube(
      line.map(([x, y, z]): Point => [x, y + high, z]),
      0.026,
      detail === 0 ? 1 : 2,
    ),
    { colour: CREAM },
  );
  if (detail === 2) return;
  part.add(
    'gloss',
    tube(
      line.map(([x, y, z]): Point => [x, y + 0.1, z]),
      0.016,
      2,
    ),
    { colour: CREAM },
  );
  for (let index = 0; index < line.length - 1; index++) {
    const [a, b] = [line[index] as Point, line[index + 1] as Point];
    const parts = Math.max(
      1,
      Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / pick(detail, 0.34, 0.68, 2)),
    );
    const at = (share: number, y: number): Point => [
      a[0] + (b[0] - a[0]) * share,
      a[1] + y,
      a[2] + (b[2] - a[2]) * share,
    ];
    for (let bay = 0; bay < parts; bay++) {
      const [from, to] = [bay / parts, (bay + 1) / parts];
      bar(part, 'gloss', at(from, 0), at(from, high), 0.018, CREAM, 2);
      bar(part, 'gloss', at(from, 0.1), at(to, high), 0.01, CREAM, 2);
      bar(part, 'gloss', at(from, high), at(to, 0.1), 0.01, CREAM, 2);
    }
  }
}

/** The steamer. The water is at 0, and its bow points along -Z. */
function steamer(detail: Detail): Part {
  const part = new Part();
  const hull: Hull = {
    length: 9.2,
    width: 1.9,
    rim: 0.72,
    keel: -0.36,
    floor: LOWER - 0.06,
    sheer: [0.42, 0.3],
    ends: [0, 0.55],
    taper: [0.36, 0.22],
    square: 3.2,
    outside: (_x, y) => (y < 0.1 ? RED : CREAM),
    inside: '#b98550',
    edge: GOLD,
    edgeMaterial: 'gold',
  };
  hullOf(part, hull, detail);
  // A blue line along the hull, just above the water.
  for (const side of [-1, 1]) {
    const count = pick(detail, 26, 14, 6);
    const stripe = Array.from({ length: count + 1 }, (_, index): Point => {
      const v = 0.03 + (index / count) * 0.95;
      const { half, rim } = gunwale(hull, v);
      return [side * (half + 0.012), rim - 0.17, (v - 0.5) * hull.length];
    });
    part.add('gloss', tube(stripe, 0.035, detail === 0 ? 1 : 2), { colour: NAVY });
  }
  planks(part, [0, LOWER, 0.35], [1.72, 6.4], '#c89a63', detail, 0.05);
  // The upper deck and the roof are the same shape, round at both ends.
  const deck = (half: number, long: number, middle: number) =>
    oblong([half, long], half * 0.92, pick(detail, 8, 5, 3)).map(
      ([x, z]) => [x, z + middle] as const,
    );
  const layer = (
    line: readonly (readonly [number, number])[],
    y: number,
    thick: number,
    top: string,
    edge: string,
  ) => {
    const count = line.length;
    const [cx, cz] = [0, line.reduce((sum, [, z]) => sum + z, 0) / count];
    for (const [height, flip, colour] of [
      [y, true, top],
      [y - thick, false, CREAM],
    ] as const) {
      part.add(
        'wood',
        sheet(
          1,
          count,
          (u, v) => {
            const [x, z] = line[Math.round(v * count) % count] as readonly [number, number];
            return [cx + (x - cx) * u, height, cz + (z - cz) * u];
          },
          flip,
        ),
        { colour },
      );
    }
    part.add(
      'gloss',
      hem(line, [
        [0, y],
        [0.03, y - 0.015],
        [0.03, y - thick + 0.015],
        [0, y - thick],
      ]),
      { colour: edge },
    );
  };
  const floor = deck(1.02, 3.35, 0.35);
  layer(floor, UPPER, 0.12, '#c89a63', CREAM);
  const roof = deck(1.1, 2.35, 1.0);
  // The roof is a striped awning, with a scalloped edge that hangs down.
  const count = roof.length;
  const bands = pick(detail, 15, 15, 5);
  const breadth = (away: number) =>
    0.09 + Math.sqrt(Math.max(0, 1.01 ** 2 - Math.max(0, Math.abs(away) - 1.34) ** 2));
  for (let band = 0; band < bands; band++) {
    for (const under of [false, true]) {
      part.add(
        'cloth',
        sheet(
          pick(detail, 10, 6, 2),
          pick(detail, 2, 1, 1),
          (u, v) => {
            const away = ((band + v) / bands - 0.5) * 4.7;
            const side = u * 2 - 1;
            const rise = 0.34 * (1 - side ** 2) * (1 - (away / 2.35) ** 4);
            return [side * breadth(away), ROOF + rise - (under ? 0.025 : 0), 1.0 + away];
          },
          !under,
        ),
        { colour: under ? '#f2d9b8' : band % 2 ? CREAM : RED },
      );
    }
  }
  part.add(
    'gold',
    hem(roof, [
      [0, ROOF + 0.02],
      [0.035, ROOF],
      [0, ROOF - 0.05],
    ]),
    { colour: GOLD },
  );
  const drops = pick(detail, 2, 1, 0);
  roof.forEach(([x, z], index) => {
    const [nx, nz] = roof[(index + 1) % count] as readonly [number, number];
    const long = Math.hypot(nx - x, nz - z);
    const tabs = Math.max(1, Math.round(long / 0.22)) * (drops > 0 ? 1 : 0);
    for (let tab = 0; tab < tabs; tab++) {
      const share = (tab + 0.5) / tabs;
      const wide = long / tabs / 2;
      const own = new Part();
      own.add(
        'cloth',
        cutout(
          polygon([
            [-wide, 0],
            [-wide, -0.1],
            [-wide * 0.5, -0.19],
            [wide * 0.5, -0.19],
            [wide, -0.1],
            [wide, 0],
          ]),
          0.014,
          detail,
        ),
        { colour: (index + tab) % 2 ? RED : CREAM },
      );
      part.join(own, {
        at: [x + (nx - x) * share, ROOF - 0.03, z + (nz - z) * share],
        turn: [0, Math.atan2(-(nz - z), nx - x), 0],
      });
    }
  });
  // Turned posts carry both decks, and a rail of lace runs between them.
  for (const side of [-1, 1]) {
    for (const z of [-1.95, -1.05, 1.75, 2.9]) {
      const x = side * (Math.abs(z) > 2.5 ? 0.78 : 0.85);
      bar(part, 'gloss', [x, LOWER, z], [x, UPPER - 0.1, z], 0.036, CREAM, detail);
      if (detail === 2) continue;
      for (const way of [-1, 1]) {
        part.add(
          'gloss',
          tube(
            Array.from({ length: 6 }, (_, index): Point => {
              const angle = (index / 5) * (Math.PI / 2);
              return [x, UPPER - 0.12 - Math.cos(angle) * 0.34, z + way * Math.sin(angle) * 0.32];
            }),
            0.016,
            2,
          ),
          { colour: CREAM },
        );
      }
    }
    for (const z of [-1.0, 0.45, 1.9, 3.1]) {
      const x = side * (z > 3 ? 0.72 : 0.98);
      bar(part, 'gloss', [x, UPPER, z], [x, ROOF, z], 0.03, CREAM, detail);
      if (detail < 2) finial(part, [x, ROOF + 0.02, z], 0.1, 1);
    }
    lace(
      part,
      [
        [side * 0.86, LOWER + 0.08, -2.2],
        [side * 0.86, LOWER + 0.08, -0.75],
      ],
      0.52,
      detail,
    );
    lace(
      part,
      [
        [side * 0.86, LOWER + 0.08, 1.5],
        [side * 0.8, LOWER + 0.08, 3.1],
      ],
      0.52,
      detail,
    );
    bulb(part, [side * 0.55, UPPER - 0.2, -1.2], 0.07, detail);
    bulb(part, [side * 0.55, UPPER - 0.2, 1.4], 0.07, detail);
    for (let light = 0; light < 14; light++) {
      bulb(part, [side * 1.06, UPPER - 0.17, -2.0 + light * 0.36], 0.036, 1);
    }
  }
  const rail = floor.map(([x, z]): Point => [x * 0.97, UPPER, 0.35 + (z - 0.35) * 0.985]);
  lace(part, [...rail, rail[0] as Point], 0.62, detail);
  for (const { x, y, z } of steamship.motion.seats) {
    seat(
      part,
      { at: [x, y, z], width: 0.56, back: 0.46, colour: y > 2 ? NAVY : RED, legs: 0.38 },
      detail === 0 ? 1 : 2,
    );
  }
  funnel(part, -0.67, detail);
  funnel(part, 0.67, detail);
  bar(part, 'gold', [-0.5, 5.15, -2.35], [0.5, 5.15, -2.35], 0.025, GOLD, detail);
  part.add('gold', new TorusGeometry(0.17, 0.025, 5, pick(detail, 22, 12, 7)), {
    at: [0, 5.15, -2.35],
    colour: GOLD,
  });
  // The captain's wheel stands out at the front, and a brass bell hangs over the bow.
  part.add('wood', soft([0.12, 0.8, 0.14], 0.03, detail), {
    at: [0, UPPER + 0.4, -2.25],
    colour: '#6b4527',
  });
  part.join(helm(0.34, detail), { at: [0, UPPER + 0.85, -2.14] });
  const bow = -hull.length / 2;
  part.add(
    'gloss',
    tube(
      [
        [0, 0.95, bow + 0.12],
        [0, 1.35, bow + 0.02],
        [0, 1.72, bow + 0.16],
        [0, 1.78, bow + 0.4],
        [0, 1.58, bow + 0.48],
        [0, 1.5, bow + 0.34],
      ],
      0.06,
      detail,
    ),
    { colour: GOLD },
  );
  part.add(
    'gold',
    lathe(
      [
        [0, 0.24],
        [0.08, 0.22],
        [0.1, 0.1],
        [0.17, 0],
        [0.14, 0],
      ].reverse() as [number, number][],
      pick(detail, 20, 12, 7),
    ),
    { at: [0, 1.06, bow + 0.98], colour: GOLD },
  );
  for (const side of [-1, 1])
    bar(
      part,
      'wood',
      [side * 0.24, 0.75, bow + 0.98],
      [0, 1.4, bow + 0.98],
      0.025,
      '#6b4527',
      detail,
    );
  // Bright brass engine works at the stern: a boiler, a dome and a pair of valves.
  part.add('gloss', new CylinderGeometry(0.42, 0.42, 1.0, pick(detail, 28, 16, 9)), {
    at: [0, LOWER + 0.5, 3.28],
    turn: LYING,
    colour: '#2d5a50',
  });
  for (const z of [2.86, 3.28, 3.7]) {
    part.add('gold', new TorusGeometry(0.425, 0.025, 4, pick(detail, 28, 16, 9)), {
      at: [0, LOWER + 0.5, z],
      colour: GOLD,
    });
  }
  part.add('bulb', new CylinderGeometry(0.2, 0.2, 0.03, pick(detail, 18, 10, 6)), {
    at: [0, LOWER + 0.45, 3.79],
    turn: LYING,
    colour: '#ff9a4a',
  });
  part.add('gold', new SphereGeometry(0.17, pick(detail, 16, 9, 6), pick(detail, 10, 6, 4)), {
    at: [0, LOWER + 0.95, 3.2],
    colour: GOLD,
  });
  flag(part, [0, 0.95, 4.35], 1.3, RED, detail);
  // Hoods over the tops of the paddles, with a rising sun and the ship's name.
  for (const side of [-1, 1]) {
    const own = new Part();
    const steps = pick(detail, 24, 14, 7);
    const arch = (radius: number, y = 0): Point[] =>
      Array.from({ length: steps + 1 }, (_, index) => {
        const angle = -0.12 + (index / steps) * (Math.PI + 0.24);
        return [Math.cos(angle) * radius, y + Math.sin(angle) * radius, 0];
      });
    const [inner, outer] = [WHEEL.radius + 0.06, WHEEL.radius + 0.24];
    const [low, high] = [arch(inner), arch(outer)];
    const band = (z: number, flip: boolean) =>
      sheet(
        steps,
        1,
        (u, v) => {
          const [x, y] = (v ? high : low)[Math.round(u * steps)] as Point;
          return [x, y, z];
        },
        flip,
      );
    own.add('gloss', band(0.17, true), { colour: CREAM });
    own.add('gloss', band(-0.15, false), { colour: CREAM });
    const skin = (line: readonly Point[], flip: boolean) =>
      sheet(
        steps,
        1,
        (u, v) => {
          const [x, y] = line[Math.round(u * steps)] as Point;
          return [x, y, -0.15 + v * 0.32];
        },
        flip,
      );
    own.add('gloss', skin(high, false), { colour: RED });
    own.add('gloss', skin(low, true), { colour: RED });
    own.add('gold', tube(arch(outer), 0.024, detail === 0 ? 1 : 2).translate(0, 0, 0.18), {
      colour: GOLD,
    });
    own.add('gold', tube(arch(inner), 0.018, detail === 0 ? 1 : 2).translate(0, 0, 0.18), {
      colour: GOLD,
    });
    for (let light = 0; light < 11; light++) {
      const angle = (light / 10) * Math.PI;
      const reach = (inner + outer) / 2;
      bulb(
        own,
        [Math.cos(angle) * reach, Math.sin(angle) * reach, 0.18],
        0.045,
        detail === 0 ? 1 : 2,
      );
    }
    part.join(own, {
      at: [side * (WHEEL.x + 0.02), WHEEL.y, WHEEL.z],
      turn: [0, (side * Math.PI) / 2, 0],
    });
    // Rubbing strakes tie the hood to the hull, in front of the wheel and behind it.
    for (const way of [-1, 1]) {
      part.add('wood', soft([0.5, 0.1, 0.16], 0.03, detail), {
        at: [side * 1.05, WHEEL.y - 0.1, WHEEL.z + way * 1.08],
        colour: '#6b4527',
      });
    }
  }
  return part;
}

/** A paddle wheel. Its axle is along X. */
function paddle(detail: Detail): Part {
  const part = new Part();
  const { radius } = WHEEL;
  const spokes = pick(detail, 12, 12, 8);
  for (const x of [-0.1, 0.1]) {
    for (const reach of [radius * 0.62, radius * 0.92]) {
      part.add(
        'gloss',
        new TorusGeometry(reach, 0.028, pick(detail, 6, 4, 3), pick(detail, 44, 24, 12)),
        {
          at: [x, 0, 0],
          turn: [0, Math.PI / 2, 0],
          colour: GOLD,
        },
      );
    }
  }
  for (let spoke = 0; spoke < spokes; spoke++) {
    const angle = (spoke / spokes) * Math.PI * 2;
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    for (const x of detail === 2 ? [0.1] : [-0.1, 0.1]) {
      bar(
        part,
        'gloss',
        [x, 0, 0],
        [x, c * radius * 0.95, s * radius * 0.95],
        0.02,
        CREAM,
        detail === 0 ? 1 : 2,
      );
    }
    part.add('gloss', soft([0.25, 0.26, 0.035], 0.012, detail), {
      at: [0, c * (radius - 0.13), s * (radius - 0.13)],
      turn: [angle, 0, 0],
      colour: spoke % 2 ? '#d1433c' : RED,
    });
  }
  part.add('gold', new CylinderGeometry(0.13, 0.13, 0.27, pick(detail, 18, 10, 6)), {
    turn: [0, 0, Math.PI / 2],
    colour: GOLD,
  });
  return part;
}

/** A pelican in a captain's cap, on a cluster of old mooring posts. It looks down the river. */
function pelican(detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.065, 0.1, 0.27);
  const white = '#fbf6ea';
  part.add(
    'gloss',
    sculpt(
      blend(
        0.2,
        egg([0, 1.35, -0.15], [0.66, 0.72, 0.95]),
        limb([0, 1.3, -0.75], [0, 1.0, -1.35], 0.32, 0.12),
        sinew([
          [0, 1.65, 0.45, 0.36],
          [0, 2.05, 0.78, 0.23],
          [0, 2.5, 0.66, 0.18],
          [0, 2.95, 0.58, 0.24],
          [0, 3.12, 0.7, 0.33],
        ]),
      ),
      [-1, 0.4, -1.7],
      [1, 3.7, 1.4],
      cell,
      (_x, y) => (y > 2.75 ? '#fff3d0' : white),
    ),
  );
  // Wings folded at its sides, with dark tips.
  part.add(
    'gloss',
    sculpt(
      mirrored(
        blend(
          0.12,
          egg([0.62, 1.45, -0.2], [0.17, 0.46, 0.8]),
          limb([0.62, 1.3, -0.7], [0.46, 1.05, -1.4], 0.17, 0.07),
        ),
      ),
      [-1, 0.7, -1.7],
      [1, 2.1, 0.8],
      cell,
      (_x, _y, z) => (z < -0.85 ? '#39424c' : '#e8e4d8'),
    ),
  );
  // The bill is long and flat, over a huge pouch.
  part.add(
    'gloss',
    sculpt(
      blend(
        0.08,
        limb([0, 3.12, 0.95], [0, 2.78, 2.35], 0.13, 0.06),
        limb([0, 2.78, 2.35], [0, 2.66, 2.4], 0.06, 0.04),
      ),
      [-0.4, 2.4, 0.7],
      [0.4, 3.4, 2.6],
      cell * 0.8,
      () => '#f2a03c',
    ),
  );
  part.add(
    'gloss',
    sculpt(
      blend(
        0.2,
        egg([0, 2.72, 1.3], [0.2, 0.36, 0.5]),
        limb([0, 2.92, 0.95], [0, 2.7, 2.2], 0.1, 0.03),
      ),
      [-0.4, 2.2, 0.6],
      [0.4, 3.2, 2.4],
      cell * 0.8,
      () => '#f6c25a',
    ),
  );
  eyes(part, [0.27, 3.22, 0.86], 0.095, detail, { facing: 1 });
  // The cap.
  const sides = pick(detail, 32, 18, 10);
  const cap = new Part();
  cap.add('gloss', new CylinderGeometry(0.33, 0.31, 0.2, sides), { at: [0, 0.1, 0], colour: NAVY });
  cap.add('gold', new CylinderGeometry(0.336, 0.336, 0.05, sides), {
    at: [0, 0.07, 0],
    colour: GOLD,
  });
  cap.add('cloth', new SphereGeometry(0.45, sides, pick(detail, 14, 8, 5)), {
    at: [0, 0.24, 0],
    size: [1, 0.36, 1],
    colour: PAINT.white,
  });
  cap.add('gloss', new SphereGeometry(0.34, sides, pick(detail, 12, 7, 4)), {
    at: [0, 0.03, 0.2],
    size: [0.95, 0.14, 0.9],
    colour: '#17191d',
  });
  cap.add('gold', new SphereGeometry(0.08, 10, 7), {
    at: [0, 0.18, 0.32],
    size: [1, 1, 0.5],
    colour: GOLD,
  });
  part.join(cap, { at: [0, 3.36, 0.66], turn: [0.06, 0, 0.1] });
  // Short orange legs with broad webbed feet.
  for (const side of [-1, 1]) {
    bar(part, 'gloss', [side * 0.27, 0.05, 0.05], [side * 0.27, 0.85, 0], 0.075, '#ee8a34', detail);
    part.add(
      'gloss',
      cutout(
        polygon([
          [-0.08, 0],
          [0.08, 0],
          [0.26, 0.42],
          [0.09, 0.38],
          [0, 0.48],
          [-0.09, 0.38],
          [-0.26, 0.42],
        ]),
        0.06,
        detail,
      ),
      { at: [side * 0.27, 0.06, -0.08], turn: [Math.PI / 2, 0, 0], colour: '#ee8a34' },
    );
  }
  return part;
}

/** The landing house: white boards, a balcony and a lookout with a lamp. */
function house(part: Part, detail: Detail): void {
  const [left, right, back, front] = [-11.0, -8.75, -3.0, 1.2];
  const [cx, cz] = [(left + right) / 2, (back + front) / 2];
  const [mid, eave] = [3.35, 5.35];
  part.box(
    'gloss',
    [right - left, eave - 0.05, front - back],
    { at: [cx, eave / 2, cz], colour: CREAM },
    detail === 2 ? 99 : 1.4,
  );
  if (detail < 2) {
    for (let course = 0; course < pick(detail, 20, 10, 0); course++) {
      const y = QUAY + 0.14 + (course * (eave - QUAY)) / pick(detail, 20, 10, 1);
      for (const [size, at] of [
        [
          [right - left + 0.05, 0.022, 0.03],
          [cx, y, front + 0.012],
        ],
        [
          [0.03, 0.022, front - back + 0.05],
          [right + 0.012, y, cz],
        ],
        [
          [0.03, 0.022, front - back + 0.05],
          [left - 0.012, y, cz],
        ],
        [
          [right - left + 0.05, 0.022, 0.03],
          [cx, y, back - 0.012],
        ],
      ] as [Point, Point][]) {
        part.box('gloss', size, { at, colour: '#ddd2b8' }, 9);
      }
    }
  }
  for (const x of [left, right]) {
    for (const z of [back, front]) {
      part.box('gloss', [0.2, eave, 0.2], { at: [x, eave / 2, z], colour: RED }, 9);
    }
  }
  // Shutters and flower boxes at every window.
  for (const [y, z] of [
    [2.2, -2.0],
    [4.4, -2.0],
    [4.4, 0.1],
  ] as const) {
    pane(
      part,
      {
        at: [right + 0.03, y, z],
        wide: 0.85,
        high: 1.05,
        turn: Math.PI / 2,
        bars: [1, 2],
        frame: PAINT.white,
      },
      detail,
    );
    for (const way of [-1, 1]) {
      part.add('gloss', soft([0.05, 1.1, 0.32], 0.015, detail), {
        at: [right + 0.05, y, z + way * 0.68],
        colour: NAVY,
      });
    }
  }
  pane(
    part,
    { at: [cx, 4.4, front + 0.03], wide: 1.0, high: 1.15, bars: [1, 2], frame: PAINT.white },
    detail,
  );
  for (const way of [-1, 1]) {
    part.add('gloss', soft([0.34, 1.2, 0.05], 0.015, detail), {
      at: [cx + way * 0.76, 4.4, front + 0.05],
      colour: NAVY,
    });
  }
  // The ticket window, under a balcony with railings.
  pane(
    part,
    {
      at: [right + 0.03, 2.2, 0.1],
      wide: 1.3,
      high: 1.1,
      turn: Math.PI / 2,
      bars: [2, 1],
      frame: GOLD,
    },
    detail,
  );
  part.add('wood', soft([0.4, 0.07, 1.6], 0.02, detail), {
    at: [right + 0.2, 1.62, 0.1],
    colour: '#8a5f37',
  });
  part.add('wood', soft([right - left + 0.5, 0.1, 0.9], 0.03, detail), {
    at: [cx, mid, front + 0.42],
    colour: '#8a5f37',
  });
  for (const x of [left - 0.1, right + 0.1])
    bar(part, 'gloss', [x, 0, front + 0.78], [x, eave - 0.1, front + 0.78], 0.055, CREAM, detail);
  lace(
    part,
    [
      [left - 0.1, mid + 0.05, front + 0.1],
      [left - 0.1, mid + 0.05, front + 0.78],
      [right + 0.1, mid + 0.05, front + 0.78],
      [right + 0.1, mid + 0.05, front + 0.1],
    ],
    0.62,
    detail,
  );
  part.join(helm(0.62, detail), { at: [cx, 2.2, front + 0.12] });
  const cover = new Part();
  gable(
    cover,
    {
      left: back - 0.35,
      right: front + 1.0,
      front: (right - left) / 2 + 0.4,
      back: -(right - left) / 2 - 0.4,
      eave,
      ridge: 6.6,
      colour: '#8e2f33',
      rows: pick(detail, 6, 4, 2),
    },
    detail,
  );
  part.join(cover, { at: [cx, 0, 0], turn: [0, -Math.PI / 2, 0] });
  for (const [z, turn] of [
    [front + 0.0, 0],
    [back, Math.PI],
  ] as const) {
    part.add(
      'gloss',
      cutout(
        polygon([
          [-(right - left) / 2, eave - 0.1],
          [(right - left) / 2, eave - 0.1],
          [0, 6.5],
        ]),
        0.08,
        detail,
      ),
      { at: [cx, 0, z - (turn ? -0.04 : 0.04)], turn: [0, turn, 0], colour: CREAM },
    );
  }
  part.add('bulb', new CylinderGeometry(0.24, 0.24, 0.08, pick(detail, 24, 12, 7)), {
    at: [cx, 5.75, front + 0.06],
    turn: LYING,
    colour: '#ffcf7d',
  });
  // The lookout has a lamp that guides the boats home.
  const sides = 8;
  part.add('gloss', new CylinderGeometry(0.62, 0.72, 0.7, sides), {
    at: [cx, 6.55, cz],
    colour: CREAM,
  });
  part.add('gold', new CylinderGeometry(0.7, 0.7, 0.07, sides), {
    at: [cx, 6.93, cz],
    colour: GOLD,
  });
  part.add('bulb', new CylinderGeometry(0.4, 0.4, 0.6, sides), {
    at: [cx, 7.26, cz],
    colour: '#ffdc93',
  });
  for (let post = 0; post < sides; post++) {
    const angle = ((post + 0.5) / sides) * Math.PI * 2;
    const [x, z] = [cx + Math.sin(angle) * 0.52, cz + Math.cos(angle) * 0.52];
    bar(part, 'gloss', [x, 6.93, z], [x, 7.6, z], 0.035, RED, detail);
  }
  part.add('gloss', new CylinderGeometry(0.04, 0.74, 0.5, sides), {
    at: [cx, 7.82, cz],
    colour: '#8e2f33',
  });
  finial(part, [cx, 8.04, cz], 0.16, detail);
}

function site(detail: Detail): Part {
  const part = new Part();
  part.add('matte', rounded([23.6, 0.1, 10.9], 0.04, detail), {
    at: [0, 0.02, 1.95],
    colour: '#86a866',
  });
  platform(
    part,
    {
      left: -11.2,
      right: 11.2,
      near: BANK + 0.04,
      far: 2.6,
      top: QUAY,
      front: 3.9,
      ways: [WAY_IN, WAY_OUT],
    },
    detail,
  );
  house(part, detail);
  // The captain stands on his own posts, tied round with rope.
  const perch: Point = [9.9, QUAY, -0.9];
  for (const [dx, dz, high] of [
    [0, 0, 1.3],
    [0.42, 0.1, 1.3],
    [-0.42, 0.1, 1.3],
    [0.22, -0.4, 1.3],
    [-0.22, -0.4, 1.3],
    [0.22, 0.44, 1.3],
    [-0.22, 0.44, 1.3],
  ] as const) {
    part.add('wood', new CylinderGeometry(0.25, 0.27, high + QUAY, pick(detail, 16, 9, 6)), {
      at: [perch[0] + dx, (high + QUAY) / 2, perch[2] + dz],
      colour: dx > 0 ? '#7a5233' : '#8a5f3c',
    });
  }
  for (const y of [1.75, 1.87, 1.99]) {
    part.add(
      'cloth',
      new TorusGeometry(0.72, 0.06, pick(detail, 7, 4, 3), pick(detail, 34, 18, 10)),
      {
        at: [perch[0], y, perch[2]],
        turn: LYING,
        colour: '#e2cf9f',
      },
    );
  }
  part.join(pelican(detail), { at: [perch[0], QUAY + 1.28, perch[2]], turn: [0, -0.75, 0] });
  // The sign hangs from two masts, dressed with bunting.
  for (const x of [-3.4, 3.4]) {
    bar(part, 'gloss', [x, QUAY, 2.3], [x, 5.3, 2.3], 0.09, CREAM, detail);
    finial(part, [x, 5.28, 2.3], 0.2, detail);
    part.join(helm(0.42, detail), { at: [x, 3.0, 2.42] });
  }
  sign(
    part,
    'PADDLE STEAMER',
    { at: [0, 4.65, 2.3], wide: 6.5, high: 0.86, board: RED, size: 0.5, both: true },
    detail,
  );
  bunting(part, [-3.4, 5.2, 2.3], [-8.8, 5.3, 1.3], 0.5, [RED, CREAM, NAVY], detail);
  bunting(part, [3.4, 5.2, 2.3], [11.0, 3.95, 2.4], 0.5, [RED, CREAM, NAVY], detail);
  // Cargo that waits to be loaded: cotton bales, barrels and a trunk.
  for (const [x, z, y] of [
    [-5.4, 1.7, 0],
    [-4.4, 1.75, 0],
    [-4.9, 1.7, 0.62],
  ] as const) {
    part.add('cloth', soft([0.9, 0.6, 0.8], 0.14, detail), {
      at: [x, QUAY + 0.3 + y, z],
      colour: '#f1e8d0',
    });
    for (const dx of [-0.24, 0.24]) {
      part.add('wood', soft([0.05, 0.63, 0.83], 0.02, detail), {
        at: [x + dx, QUAY + 0.3 + y, z],
        colour: '#8a5f37',
      });
    }
  }
  for (const [x, z] of [
    [4.5, 1.8],
    [5.2, 1.9],
    [4.9, 1.25],
  ] as const) {
    barrel(part, [x, QUAY, z], 1, detail);
  }
  for (const x of [-1.6, 1.6]) {
    seat(
      part,
      { at: [x, QUAY + 0.5, 1.5], width: 1.6, back: 0.55, colour: '#a9764a', legs: 0.45 },
      detail,
    );
  }
  for (const x of [-6.0, -2.9, 2.9, 6.0])
    lamp(part, [x, QUAY, 0.3], 2.5, detail, { colour: NAVY, globes: 1 });
  // Iron posts for the ropes, clear of the boat.
  for (const x of [-4.2, 4.2]) {
    part.add('metal', new CylinderGeometry(0.13, 0.18, 0.45, pick(detail, 16, 9, 6)), {
      at: [x, QUAY + 0.22, -3.2],
      colour: PAINT.iron,
    });
    part.add('metal', new CylinderGeometry(0.22, 0.18, 0.12, pick(detail, 16, 9, 6)), {
      at: [x, QUAY + 0.48, -3.2],
      colour: PAINT.iron,
    });
    part.add(
      'cloth',
      new TorusGeometry(0.2, 0.045, pick(detail, 6, 4, 3), pick(detail, 22, 12, 7)),
      { at: [x, QUAY + 0.25, -3.2], turn: LYING, colour: '#e2cf9f' },
    );
  }
  // A great anchor in a bed of flowers, in front of the quay.
  const anchor = new Part();
  bar(anchor, 'metal', [0, 0, 0], [0, 1.9, 0], 0.1, NAVY, detail);
  bar(anchor, 'metal', [-0.55, 1.5, 0], [0.55, 1.5, 0], 0.075, NAVY, detail);
  anchor.add(
    'metal',
    new TorusGeometry(0.2, 0.055, pick(detail, 8, 5, 3), pick(detail, 26, 14, 8)),
    { at: [0, 2.08, 0], colour: NAVY },
  );
  anchor.add(
    'metal',
    tube(
      Array.from({ length: 13 }, (_, index): Point => {
        const angle = Math.PI * (1.08 + (index / 12) * 0.84);
        return [Math.cos(angle) * 0.92, 0.86 + Math.sin(angle) * 0.86, 0];
      }),
      0.1,
      detail,
    ),
    { colour: NAVY },
  );
  for (const side of [-1, 1]) {
    anchor.add(
      'metal',
      cutout(
        polygon([
          [-0.24, 0],
          [0.24, 0],
          [0, 0.46],
        ]),
        0.1,
        detail,
      ),
      { at: [side * 0.88, 0.56, -0.05], turn: [0, 0, side * -0.2], colour: NAVY },
    );
  }
  part.join(anchor, { at: [0, 0.16, 5.2], turn: [-0.12, 0.2, 0] });
  for (let bloom = 0; bloom < 9; bloom++) {
    const angle = (bloom / 9) * Math.PI * 2;
    posy(
      part,
      [Math.cos(angle) * 1.7, 0.08, 5.2 + Math.sin(angle) * 0.75],
      0.34,
      detail,
      [RED, PAINT.yellow, '#f2a0b4'][bloom % 3],
    );
  }
  for (const x of [-4.6, 4.6]) {
    for (const [dx, dz] of [
      [-0.5, 5.6],
      [0.2, 5.0],
      [0.7, 5.7],
    ] as const) {
      rushes(part, [x + dx, 0.06, dz], 1.0, detail);
    }
  }
  for (const x of [-10.2, 10.2]) shadeTree(part, [x, 0, 5.0], 4.2, detail);
  frontage(part, 11.75, [4.2, 7.3], [WAY_IN, WAY_OUT], detail);
  return part;
}

export default {
  build: (detail) => ({
    static: site(detail),
    steamer: steamer(detail),
    paddle: paddle(detail),
  }),
  shading: 0.55,
  isApart: true,
} satisfies ModelSource;
