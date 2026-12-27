import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import rapids from '../../../src/simulation/content/rides/river-rapids.json' with { type: 'json' };
import { cutout, smooth, soft } from '../kit/buildings.ts';
import {
  PAINT,
  archway,
  bar,
  beam,
  bulb,
  fenceRound,
  flag,
  lantern,
  rounded,
  sheet,
} from '../kit/fairground.ts';
import { bush, fern, heightOf, land, rock, scatter, tree, tufts } from '../kit/landscape.ts';
import type { Ground } from '../kit/landscape.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { gable, log, platform, posts } from '../kit/rustic.ts';
import {
  bowWave,
  conveyor,
  foamParts,
  runs,
  sprayParts,
  surface,
  trough,
  waterfall,
  waterway,
} from '../kit/waterways.ts';
import type { Waterway } from '../kit/waterways.ts';

type Point = [number, number, number];

const HALF = [17.75, 14.75] as const;
const [WAY_IN, WAY_OUT] = [-7.5, 1.5];
const DECK = 1;
const STONE = ['#8d6f58', '#a98867'] as const;

const GROUND: Ground = {
  half: HALF,
  bank: 0.42,
  rough: 0.42,
  margin: 0.55,
  hills: [
    // A peak with a waterfall, between two arms of the river.
    { x: 0.1, z: -7.6, radius: 4.3, height: 5.6 },
    { x: 0.6, z: -3, radius: 3, height: 2.2 },
    { x: 9.9, z: -5.5, radius: 4.2, height: 2.3 },
    { x: 9.6, z: 1.6, radius: 3.6, height: 1.3 },
    { x: -9.7, z: -6.4, radius: 4, height: 3.4 },
    { x: -9.6, z: 0.4, radius: 3.4, height: 1.6 },
  ],
  level: [{ x: 0, z: 13, width: 40, depth: 3.6, y: 0.06 }],
};

/** A round boat with six seats that face each other. The top of the water is at 0. */
function boat(kind: number, detail: Detail): Part {
  const part = new Part();
  const colour = [PAINT.red, PAINT.yellow, PAINT.teal][kind % 3] as string;
  const sides = pick(detail, 40, 24, 12);
  const radius = rapids.motion.boat.width / 2;
  const tubes = [
    [radius - 0.24, 0.02, 0.24, '#33373b'],
    [radius - 0.22, 0.36, 0.17, colour],
  ] as const;
  for (const [out, y, thick, paint] of tubes) {
    part.add('gloss', new TorusGeometry(out, thick, pick(detail, 10, 7, 5), sides), {
      at: [0, y, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: (x, _, z) =>
        paint === colour && Math.floor((Math.atan2(z, x) / Math.PI) * 6 + 6.25) % 2
          ? PAINT.cream
          : paint,
    });
  }
  part.add('matte', new CylinderGeometry(radius - 0.24, radius - 0.5, 0.36, sides), {
    at: [0, -0.13, 0],
    colour: '#5a6067',
  });
  part.add('wood', new CylinderGeometry(radius - 0.3, radius - 0.3, 0.04, sides), {
    at: [0, 0.05, 0],
    colour: (x) => (Math.floor(x * 5 + 20) % 2 ? '#c89a63' : '#b98550'),
  });
  // A wheel in the middle to hold on to.
  part.add('metal', new CylinderGeometry(0.07, 0.1, 0.66, pick(detail, 14, 8, 5)), {
    at: [0, 0.38, 0],
    colour: PAINT.steel,
  });
  part.add(
    'gloss',
    new TorusGeometry(0.27, 0.035, pick(detail, 8, 5, 4), pick(detail, 30, 16, 8)),
    {
      at: [0, 0.74, 0],
      turn: [Math.PI / 2, 0, 0],
      colour,
    },
  );
  if (detail < 2) {
    for (let spoke = 0; spoke < 3; spoke++) {
      const turn = (spoke / 3) * Math.PI * 2;
      bar(
        part,
        'metal',
        [0, 0.72, 0],
        [Math.cos(turn) * 0.27, 0.74, Math.sin(turn) * 0.27],
        0.02,
        PAINT.steel,
        detail,
      );
    }
    part.add('gold', new SphereGeometry(0.075, 12, 8), { at: [0, 0.76, 0], colour: PAINT.gold });
  }
  for (const { x, y, z } of rapids.motion.boat.seats) {
    const turn = Math.atan2(x, z);
    const seat = new Part();
    seat.add('gloss', soft([0.62, 0.12, 0.46], 0.04, detail), {
      at: [0, y - 0.06, 0.02],
      colour: PAINT.navy,
    });
    seat.add('gloss', soft([0.6, 0.62, 0.12], 0.04, detail), {
      at: [0, y + 0.3, 0.27],
      turn: [0.16, 0, 0],
      colour: PAINT.navy,
    });
    seat.add('matte', soft([0.56, 0.32, 0.36], 0.02, detail), {
      at: [0, y - 0.24, 0.05],
      colour: '#5a6067',
    });
    if (detail < 2) {
      seat.add('gloss', soft([0.42, 0.1, 0.13], 0.02, detail), {
        at: [0, y + 0.52, 0.3],
        turn: [0.16, 0, 0],
        colour,
      });
      for (const side of [-1, 1]) {
        bar(
          seat,
          'metal',
          [side * 0.33, y - 0.02, 0.2],
          [side * 0.33, y + 0.2, 0.16],
          0.022,
          PAINT.steel,
          detail,
        );
        bar(
          seat,
          'metal',
          [side * 0.33, y + 0.2, 0.16],
          [side * 0.33, y + 0.2, -0.12],
          0.022,
          PAINT.steel,
          detail,
        );
      }
    }
    const out = Math.hypot(x, z);
    part.join(seat, { at: [Math.sin(turn) * out, 0, Math.cos(turn) * out], turn: [0, turn, 0] });
  }
  if (detail === 2) return part;
  // Ropes round the outside, tied on with brass rings.
  for (let index = 0; index < 12; index++) {
    const place = (turn: number, sag: number): Point => [
      Math.cos(turn) * (radius + 0.005 + sag * 0.3),
      0.2 - sag,
      Math.sin(turn) * (radius + 0.005 + sag * 0.3),
    ];
    const [a, b] = [(index / 12) * Math.PI * 2, ((index + 1) / 12) * Math.PI * 2];
    part.add('gold', new SphereGeometry(0.035, 8, 6), { at: place(a, 0), colour: PAINT.gold });
    bar(part, 'cloth', place(a, 0), place((a + b) / 2, 0.07), 0.014, PAINT.cream, 1);
    bar(part, 'cloth', place((a + b) / 2, 0.07), place(b, 0), 0.014, PAINT.cream, 1);
  }
  return part;
}

function station(part: Part, detail: Detail): void {
  const [left, right, near, far] = [-9.6, 3.6, 10.68, 13.0];
  platform(
    part,
    { left, right, near, far, top: DECK, front: 14.5, ways: [WAY_IN, WAY_OUT] },
    detail,
  );
  // A log shelter that reaches right over the boats.
  const [middle, eave, ridge] = [(left + right) / 2, 3.9, 5.5];
  posts(
    part,
    [left + 0.6, middle, right - 0.6],
    [6.35, far - 0.3],
    { top: eave, foot: 0.3 },
    detail,
  );
  gable(
    part,
    {
      left: left - 0.2,
      right: right + 0.2,
      front: far + 0.5,
      back: 5.9,
      eave,
      ridge,
      colour: '#8c4a2f',
      rows: 13,
    },
    detail,
  );
  log(part, [middle, ridge + 0.06, (far + 0.5 + 5.9) / 2], right - left + 1.2, 0.17, 0, detail);
  for (const x of [left + 2.4, right - 2.4]) lantern(part, [x, eave - 0.45, 11.6], 0.42, detail);

  // The sign: two paddles crossed behind a lifebuoy.
  const [x, y, z] = [middle, eave + 0.72, far + 0.66];
  part.add('wood', rounded([4.4, 1.15, 0.14], 0.06, detail), {
    at: [x, y, z - 0.06],
    colour: '#c69a63',
  });
  part.add('gloss', rounded([4.1, 0.88, 0.16], 0.05, detail), {
    at: [x, y, z - 0.05],
    colour: '#2d6f80',
  });
  const swell = (lift: number) =>
    smooth([
      [-1.95, -0.4],
      [-1.95, -0.16 + lift],
      [-1.4, 0.02 + lift],
      [-0.8, -0.16 + lift],
      [-0.2, 0.02 + lift],
      [0.4, -0.16 + lift],
      [1, 0.02 + lift],
      [1.6, -0.16 + lift],
      [1.95, -0.02 + lift],
      [1.95, -0.4],
    ]);
  if (detail < 2) {
    part.add('gloss', cutout(swell(0.06), 0.03, detail), {
      at: [x, y, z + 0.03],
      colour: '#59b3b8',
    });
    part.add('gloss', cutout(swell(-0.12), 0.03, detail), {
      at: [x, y, z + 0.06],
      colour: PAINT.cream,
    });
    for (const side of [-1, 1]) {
      bar(
        part,
        'wood',
        [x - side * 0.8, y - 0.42, z + 0.13],
        [x + side * 0.8, y + 0.5, z + 0.13],
        0.035,
        '#dcb27a',
        detail,
      );
      for (const end of [-1, 1]) {
        part.add('gloss', rounded([0.48, 0.22, 0.04], 0.02, detail), {
          at: [x + side * end * 0.98, y + 0.04 + end * 0.56, z + 0.13],
          turn: [0, 0, side * 0.52],
          colour: PAINT.red,
        });
      }
    }
    part.add('gloss', new TorusGeometry(0.36, 0.11, 10, 32), {
      at: [x, y + 0.04, z + 0.2],
      colour: (px, py) =>
        Math.floor((Math.atan2(py - y - 0.04, px - x) / Math.PI) * 4 + 8.5) % 2
          ? PAINT.red
          : PAINT.white,
    });
    for (let index = 0; index < 13; index++) {
      const share = index / 12;
      bulb(part, [x - 2.1 + share * 4.2, y + 0.62, z], 0.05, detail);
      bulb(part, [x - 2.1 + share * 4.2, y - 0.62, z], 0.05, detail);
    }
  }
}

/** Rocks along both banks, which never reach into the way of the boats. */
function banks(
  part: Part,
  way: Waterway,
  isWild: (distance: number) => boolean,
  height: (x: number, z: number) => number,
  detail: Detail,
): void {
  const half = way.motion.halfWidth;
  const gap = pick(detail, 1.05, 1.7, 3.2);
  for (let distance = 0; distance < way.length; distance += gap) {
    if (!isWild(distance)) continue;
    for (const side of [-1, 1]) {
      const size = (0.34 + random() ** 2 * 0.55) * pick(detail, 1, 1.15, 1.5);
      const out = half + 0.12 + size * 0.95;
      const [x, y, z] = way.at(
        distance + (random() - 0.5) * 0.7,
        side * out,
        0.02 + random() * 0.12,
      );
      if (Math.abs(x) > HALF[0] - 0.3 || Math.abs(z) > HALF[1] - 0.3) continue;
      rock(
        part,
        [x, Math.max(y, height(x, z) - 0.1), z],
        [size, size * (0.8 + random() * 0.5), size],
        detail,
        STONE,
      );
    }
  }
}

function site(detail: Detail): Part {
  const part = new Part();
  const way = waterway(rapids);
  const height = heightOf(way, GROUND);
  const half = way.motion.halfWidth;
  const isDry = (x: number, z: number, room: number) => {
    for (let distance = 0; distance < way.length; distance += 0.6) {
      const [px, , pz] = way.at(distance, 0, 0);
      if (Math.hypot(px - x, pz - z) < half + room) return false;
    }
    return (
      z < 10.4 ||
      (z > 13.4 && Math.abs(x - WAY_IN) > 1.2 && Math.abs(x - WAY_OUT) > 1.2) ||
      x > 5 ||
      x < -11
    );
  };
  const places = scatter(pick(detail, 120, 60, 0), [HALF[0] - 0.4, HALF[1] - 0.4], 0.6, (x, z) =>
    isDry(x, z, 0.7),
  );

  land(
    part,
    GROUND,
    height,
    {
      grass: ['#6f8f45', '#7c9a4c', '#668642', '#86a052'],
      rock: ['#8d6f58', '#9d7c5f', '#7f6350', '#b0906d'],
      shore: '#a58c66',
    },
    detail,
  );
  // The river is built between boards along the station and up the lift.
  const [lift] = runs(way, way.isLift);
  const built = (distance: number) =>
    distance > way.length - 9 || distance < (lift?.[1] ?? 0) + 3.2;
  for (const run of runs(way, built)) {
    trough(part, way, run, detail, {
      wall: '#8a5f37',
      rib: '#5f3d22',
      edge: '#a9774a',
      below: 0.6,
      above: 0.3,
    });
  }
  surface(part, way, half - 0.01, detail, built);
  surface(part, way, half + 0.62, detail, (distance) => !built(distance));
  if (lift) conveyor(part, way, lift, { halfWidth: 1.05, under: 0.34 }, detail);
  banks(part, way, (distance) => !built(distance), height, detail);
  const top = height(0.7, -6.6) + 0.12;
  waterfall(
    part,
    { from: [0.7, top, -6.6], turn: 0, foot: 2.86, over: 1.1, out: 1.75, wide: 0.85 },
    detail,
  );
  for (const side of [-1, 1]) {
    rock(part, [1.5, top - 0.1, -6.6 + side * 1.25], [0.8, 0.75, 0.6], detail, STONE);
    rock(part, [2.5, 3.26, -6.6 + side * 1.5], [0.6, 0.9, 0.6], detail, STONE);
  }
  station(part, detail);
  // Bulbs up both sides of the lift.
  if (lift) {
    for (let index = 0; index <= 10; index++) {
      const place = lift[0] + ((lift[1] - lift[0]) * index) / 10;
      for (const side of [-1, 1])
        bulb(part, way.at(place, side * (half + 0.06), 0.44), 0.06, detail);
    }
  }

  for (const [x, z, tall] of [
    [9.6, -6.4, 6.0],
    [11.2, -3.6, 4.4],
    [-10.2, -7.6, 5.4],
    [-10.6, 0.8, 5],
    [-0.9, -12.2, 4.6],
    [9.8, 3.2, 5.2],
    [15.4, 13.2, 5.4],
    [-15.6, 13, 5],
  ] as const) {
    tree(part, 'pine', [x, height(x, z) - 0.1, z], tall, detail);
  }
  places.forEach(([x, z], index) => {
    const at: Point = [x, height(x, z), z];
    if (index % 9 === 0)
      bush(
        part,
        at,
        0.34 + (index % 4) * 0.06,
        detail,
        ['#5f8a3e', '#6f9a48', '#527b38'],
        index % 2 ? '#e9c23f' : '#d95f7e',
      );
    else if (index % 6 === 1) fern(part, at, 0.45, detail);
    else if (index % 5 === 2) rock(part, at, 0.24 + (index % 3) * 0.1, detail === 0 ? 1 : 2, STONE);
  });
  tufts(
    part,
    places.map(([x, z]) => [x, height(x, z), z] as const),
    detail,
  );
  // A flag on the peak.
  const peak = height(-0.6, -8.4);
  if (detail < 2)
    flag(part, [-0.6, peak - 0.1, -8.4], Math.min(2.2, 8.7 - peak), PAINT.red, detail);
  log(part, [7.2, 0.35, 13.2], 3.2, 0.3, 0.1, detail);
  log(part, [7.5, 0.3, 14], 2.6, 0.25, -0.05, detail);
  // A dry canoe on trestles, beside the way in.
  const canoe = (u: number, v: number, thin: number): Point => {
    const along = v * 2 - 1;
    const wide = 0.42 * (1 - along ** 4) ** 0.8 - thin * 0.7 + 0.01;
    const turn = Math.PI * (u - 0.5);
    return [
      along * 2.1,
      0.95 - Math.cos(turn) * (0.42 - thin) + 0.22 * along ** 4,
      Math.sin(turn) * wide,
    ];
  };
  const own = new Part();
  own.add(
    'gloss',
    sheet(pick(detail, 12, 7, 4), pick(detail, 26, 12, 6), (u, v) => canoe(u, v, 0), true),
    {
      colour: (_, y) => (y > 0.86 ? PAINT.cream : PAINT.red),
    },
  );
  own.add(
    'wood',
    sheet(pick(detail, 12, 7, 4), pick(detail, 26, 12, 6), (u, v) => canoe(u, v, 0.05)),
    { colour: '#c69a63' },
  );
  for (const x of [-1.1, 1.1]) {
    beam(own, [x, 0, -0.4], [x, 0.62, 0.3], 0.09, '#6b4527');
    beam(own, [x, 0, 0.4], [x, 0.62, -0.3], 0.09, '#6b4527');
  }
  part.join(own, { at: [-12.8, 0.05, 13.4], turn: [0, 0.08, 0] });

  fenceRound(part, 17.8, 14.8, [WAY_IN, WAY_OUT], detail);
  archway(part, [WAY_IN, 0, 14.8], true, detail);
  archway(part, [WAY_OUT, 0, 14.8], false, detail);
  return part;
}

export default {
  build: (detail) => ({
    static: site(detail),
    'boat-0': boat(0, detail),
    'boat-1': boat(1, detail),
    'boat-2': boat(2, detail),
    wave: bowWave(1.45, 0.75, detail),
    ...sprayParts(detail),
    ...foamParts(0.42, detail),
  }),
  shading: 0.55,
  isApart: true,
} satisfies ModelSource;
