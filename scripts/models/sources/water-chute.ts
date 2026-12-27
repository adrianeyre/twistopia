import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import chute from '../../../src/simulation/content/rides/water-chute.json' with { type: 'json' };
import { soft } from '../kit/buildings.ts';
import {
  PAINT,
  archway,
  bar,
  bulb,
  flag,
  planks,
  rounded,
  sheet,
  tube,
} from '../kit/fairground.ts';
import { tree } from '../kit/landscape.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { platform } from '../kit/rustic.ts';
import { blend, egg, sculpt } from '../kit/sculpt.ts';
import {
  WATER,
  bowWave,
  conveyor,
  foamParts,
  lay,
  runs,
  sprayParts,
  surface,
  trestles,
  trough,
  waterway,
} from '../kit/waterways.ts';
import {
  arcade,
  bunting,
  dome,
  fence,
  fountain,
  gunwale,
  hem,
  hullOf,
  lamp,
  lilies,
  oblong,
  pane,
  posy,
  seat,
  sign,
  sinew,
} from '../kit/waterways-rides.ts';
import type { Hull, Point } from '../kit/waterways-rides.ts';

const HALF = [11.85, 17.85] as const;
const [WAY_IN, WAY_OUT] = [-7.5, 1.5];
const LEVEL = 0.7;
const DECK = 1.0;
const [CREAM, RED, COPPER] = ['#fbf3df', '#c2403a', '#5fa893'];
/** The lagoon, and the island in the middle of it. */
const LAGOON = { x: -1.95, z: 8.0, half: [9.7, 6.75], corner: 3.6 } as const;
const ISLAND = { x: -2.1, z: 6.6, half: [4.3, 3.3], corner: 2 } as const;
/** The pavilion at the top: its walls, its floor and the underside of its roof. */
const HALL = {
  left: -11.1,
  right: 6.9,
  front: -12.5,
  back: -17.1,
  floor: 9.0,
  roof: 13.0,
} as const;
const [LIFT_X, CHUTE_X, LANE_Z] = [-8.8, 4.6, -14.8];

const way = waterway(chute);
const heightAt = (place: number) => way.at(place, 0, 0)[1];

function lagoon(part: Part, detail: Detail): void {
  const each = pick(detail, 10, 6, 3);
  const ring = ({ x, z, half, corner }: typeof LAGOON | typeof ISLAND) =>
    oblong([half[0], half[1]], corner, each).map(([px, pz]) => [px + x, pz + z] as const);
  const [outer, inner] = [ring(LAGOON), ring(ISLAND)];
  const coping = [
    [-0.06, -0.3],
    [-0.06, LEVEL + 0.2],
    [0, LEVEL + 0.27],
    [0.3, LEVEL + 0.27],
    [0.36, LEVEL + 0.2],
    [0.36, LEVEL + 0.12],
    [0.24, LEVEL + 0.1],
    [0.24, 0],
  ] as const;
  const shade = (_: number, y: number) =>
    y > LEVEL + 0.09 ? CREAM : y > 0.4 ? '#c98f6a' : '#a96f52';
  part.add('matte', hem(outer, coping), { colour: shade });
  part.add(
    'matte',
    hem(
      inner,
      coping.map(([out, y]) => [-out, y] as const),
      true,
    ),
    { colour: shade },
  );
  const count = outer.length;
  part.add(
    'water',
    sheet(
      count,
      pick(detail, 9, 5, 2),
      (u, v) => {
        const [ax, az] = inner[Math.round(u * count) % count] ?? [0, 0];
        const [bx, bz] = outer[Math.round(u * count) % count] ?? [0, 0];
        return [ax + (bx - ax) * v, LEVEL, az + (bz - az) * v];
      },
      true,
    ),
    { colour: WATER.deep },
  );
  // The island is a lawn, with a gravel ring round the fountain and flowerbeds at its corners.
  part.add(
    'matte',
    sheet(
      count,
      1,
      (u, v) => {
        const [x, z] = inner[Math.round(u * count) % count] ?? [0, 0];
        return [
          ISLAND.x + (x - ISLAND.x) * v * 0.97,
          LEVEL + 0.24,
          ISLAND.z + (z - ISLAND.z) * v * 0.97,
        ];
      },
      true,
    ),
    { colour: '#79a84f' },
  );
  part.add('matte', new CylinderGeometry(2.45, 2.45, 0.04, pick(detail, 40, 22, 12)), {
    at: [ISLAND.x, LEVEL + 0.25, ISLAND.z],
    colour: '#e6d3a4',
  });
  fountain(part, [ISLAND.x, LEVEL + 0.25, ISLAND.z], 1.05, { jets: 8 }, detail);
  const flowers = [RED, '#f2b632', '#f2a0b4'];
  for (let bed = 0; bed < pick(detail, 22, 14, 8); bed++) {
    const angle = (bed / pick(detail, 22, 14, 8)) * Math.PI * 2;
    const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
    const reach = 1 / Math.max(Math.abs(sin) / 3.7, Math.abs(cos) / 2.7);
    const out = Math.min(reach, 3.75);
    posy(
      part,
      [ISLAND.x + sin * out, LEVEL + 0.22, ISLAND.z + cos * out],
      0.36,
      detail === 0 ? 1 : 2,
      flowers[bed % 3],
    );
  }
  for (const side of [-1, 1]) {
    lamp(part, [ISLAND.x + side * 3.3, LEVEL + 0.24, ISLAND.z + 1.9], 2.2, detail, {
      colour: '#2f5f57',
      globes: 2,
    });
  }
  lilies(
    part,
    [
      [-6.9, 2.4],
      [-5.6, 2.1],
      [0.4, 2.3],
      [-10.9, 3.4],
      [1.3, 2.9],
    ],
    LEVEL,
    detail,
  );
}

/** Lattice trestles, a white trough and red edges, up one side and down the other. */
function slopes(part: Part, detail: Detail): void {
  const [liftRange] = runs(way, way.isLift);
  if (liftRange) {
    conveyor(part, way, liftRange, { halfWidth: 0.95, under: 0.27 }, detail);
    trough(part, way, [liftRange[0] + 1.5, liftRange[1]], detail, {
      wall: CREAM,
      rib: RED,
      edge: RED,
      above: 0.42,
      below: 0.45,
    });
    // Lamps up the outside of the climb, and a handrail between them.
    const count = pick(detail, 6, 6, 3);
    const rail: Point[] = [];
    for (let post = 0; post <= count; post++) {
      const place = liftRange[0] + 2 + ((liftRange[1] - liftRange[0] - 2) * post) / count;
      const [x, y, z] = way.at(place, -1.85, 0.4);
      bar(part, 'metal', [x, y - 0.2, z], [x, y + 1.3, z], 0.04, PAINT.white, detail);
      bulb(part, [x, y + 1.42, z], 0.13, detail);
      rail.push([x, y + 0.85, z]);
    }
    part.add('metal', tube(rail, 0.03, detail === 0 ? 1 : 2), { colour: PAINT.white });
  }
  const high = runs(way, (place) => !way.isLift(place) && heightAt(place) > LEVEL + 0.35);
  for (const range of high) {
    trough(part, way, range, detail, {
      wall: CREAM,
      rib: RED,
      edge: RED,
      above: 0.5,
      below: 0.42,
    });
    // Foam that streaks down the steep part.
    for (const [side, start] of [
      [-0.95, 0.1],
      [0.2, 0.35],
      [1.05, 0.2],
    ] as const) {
      const [from, to] = [way.corner(6) + 2.2, way.corner(7) - 1];
      lay(part, way, from + (to - from) * start, to, {
        material: 'matte',
        colour: '#e6f5f5',
        step: 1,
        profile: [
          [side - 0.09, 0.02],
          [side + 0.09, 0.02],
        ],
      });
    }
  }
  const places: number[] = [];
  for (let place = 0; place < way.length; place += pick(detail, 2.3, 2.3, 5.2)) {
    const [, y, z] = way.at(place, 0, 0);
    if (y > 1.6 && z > HALL.front + 0.3) places.push(place);
  }
  trestles(part, way, places, detail, { colour: '#f1e6cc', under: 0.5 });
}

/** The pavilion that the boats sail through: two floors, an arcade and three copper domes. */
function pavilion(part: Part, detail: Detail): void {
  const { left, right, front, back, floor, roof } = HALL;
  const [wide, deep] = [right - left, front - back];
  const [cx, cz] = [(left + right) / 2, (front + back) / 2];
  part.box(
    'gloss',
    [wide, floor - 0.2, deep],
    { at: [cx, (floor - 0.2) / 2 + 0.05, cz], colour: CREAM },
    1.5,
  );
  part.box(
    'gloss',
    [wide + 0.3, 0.7, deep + 0.3],
    { at: [cx, 0.35, cz], colour: '#a96f52' },
    detail === 2 ? 99 : 1.5,
  );
  for (const [y, tall, out] of [
    [4.55, 0.2, 0.36],
    [8.45, 0.26, 0.44],
    [8.75, 0.3, 0.7],
  ] as const) {
    part.add('gloss', soft([wide + out, tall, deep + out], 0.05, detail), {
      at: [cx, y, cz],
      colour: y === 8.45 ? RED : PAINT.white,
    });
  }
  // Tall windows between pilasters, on all four sides.
  const face = (
    along: number,
    count: number,
    place: (share: number) => { x: number; z: number; turn: number },
  ) => {
    for (let bay = 0; bay <= count; bay++) {
      const { x, z, turn } = place(bay / count);
      part.add('gloss', soft([0.42, floor - 1.1, 0.42], 0.04, detail), {
        at: [x, (floor - 1.1) / 2 + 0.6, z],
        turn: [0, turn, 0],
        colour: PAINT.white,
      });
      if (bay === count) continue;
      const mid = place((bay + 0.5) / count);
      const width = Math.min(1.15, along / count - 0.8);
      for (const [y, high] of [
        [2.5, 2.7],
        [6.4, 2.5],
      ] as const) {
        pane(
          part,
          {
            at: [mid.x, y, mid.z],
            wide: width,
            high,
            turn: mid.turn,
            arch: true,
            bars: [1, 3],
            frame: y > 5 ? RED : PAINT.white,
          },
          detail,
        );
      }
    }
  };
  const bays = pick(detail, 9, 9, 5);
  face(wide, bays, (share) => ({ x: left + wide * share, z: front, turn: 0 }));
  face(wide, bays, (share) => ({ x: right - wide * share, z: back, turn: Math.PI }));
  face(deep, 2, (share) => ({ x: right, z: front - deep * share, turn: Math.PI / 2 }));
  face(deep, 2, (share) => ({ x: left, z: back + deep * share, turn: -Math.PI / 2 }));

  // The floor that the boats pass over, and the arcade that holds the roof up.
  planks(part, [cx, floor + 0.05, cz], [wide + 0.6, deep + 0.6], '#c89a63', detail);
  const high = roof - floor;
  const [frontZ, backZ] = [front + 0.05, back - 0.05];
  const look = { high, colour: PAINT.white, trim: RED };
  // The columns are 2 m apart, except where the boats come in and go out.
  arcade(
    part,
    [left, floor, frontZ],
    [right, floor, frontZ],
    { ...look, bays: 9, open: [1, 8] },
    detail,
  );
  arcade(part, [left, floor, backZ], [right, floor, backZ], { ...look, bays: 9 }, detail);
  arcade(part, [right, floor, frontZ], [right, floor, backZ], { ...look, bays: 2 }, detail);
  arcade(part, [left, floor, frontZ], [left, floor, backZ], { ...look, bays: 2 }, detail);
  // Balustrades between the columns.
  const rail = (from: Point, to: Point) => {
    const long = Math.hypot(to[0] - from[0], to[2] - from[2]);
    for (const y of [0.25, 0.95]) {
      bar(
        part,
        'gloss',
        [from[0], floor + y, from[2]],
        [to[0], floor + y, to[2]],
        0.055,
        PAINT.white,
        1,
      );
    }
    const count = Math.round(long / pick(detail, 0.3, 0.9, 9));
    for (let index = 0; index < count; index++) {
      const share = (index + 0.5) / count;
      part.add('gloss', new CylinderGeometry(0.045, 0.07, 0.68, pick(detail, 8, 5, 3)), {
        at: [from[0] + (to[0] - from[0]) * share, floor + 0.6, from[2] + (to[2] - from[2]) * share],
        colour: PAINT.white,
      });
    }
  };
  rail([left + 4, 0, frontZ], [right - 4, 0, frontZ]);
  rail([left, 0, backZ], [right, 0, backZ]);
  rail([left, 0, frontZ], [left, 0, backZ]);
  rail([right, 0, frontZ], [right, 0, backZ]);

  // The roof, with a frieze of lights round it.
  part.add('gloss', soft([wide + 0.7, 0.5, deep + 0.7], 0.06, detail), {
    at: [cx, roof + 0.25, cz],
    colour: CREAM,
  });
  part.add('gloss', soft([wide + 1.0, 0.16, deep + 1.0], 0.05, detail), {
    at: [cx, roof + 0.56, cz],
    colour: (_, y) => (y > roof + 0.6 ? '#8fa79c' : RED),
  });
  const lights = pick(detail, 34, 20, 9);
  for (let light = 0; light <= lights; light++) {
    const x = left - 0.2 + ((wide + 0.4) * light) / lights;
    for (const z of [front + 0.42, back - 0.42])
      bulb(part, [x, roof + 0.25, z], 0.06, detail === 0 ? 1 : 2);
  }
  const copper = [COPPER, '#6fb8a2'];
  for (const [x, radius, tall] of [
    [LIFT_X, 1.5, 1.75],
    [CHUTE_X, 1.5, 1.75],
    [cx, 2.05, 2.3],
  ] as const) {
    const drum = x === cx ? 0.85 : 0.6;
    part.add('gloss', new CylinderGeometry(radius * 0.94, radius, drum, pick(detail, 36, 20, 12)), {
      at: [x, roof + 0.6 + drum / 2, LANE_Z],
      colour: CREAM,
    });
    for (let window = 0; window < pick(detail, 12, 8, 0); window++) {
      const angle = (window / pick(detail, 12, 8, 1)) * Math.PI * 2;
      pane(
        part,
        {
          at: [
            x + Math.sin(angle) * radius * 0.95,
            roof + 0.62 + drum / 2,
            LANE_Z + Math.cos(angle) * radius * 0.95,
          ],
          wide: 0.34,
          high: drum * 0.62,
          turn: angle,
          bars: [0, 0],
          frame: RED,
        },
        2,
      );
    }
    dome(
      part,
      [x, roof + 0.6 + drum, LANE_Z],
      radius,
      tall,
      { colours: copper, ribs: x === cx ? 16 : 12, spike: x === cx ? 0.55 : 0.42 },
      x === cx || detail === 2 ? detail : 1,
    );
  }
  for (const x of [left + 0.3, right - 0.3]) {
    flag(part, [x, roof + 0.6, front - 0.1], 2, RED, detail);
    flag(part, [x, roof + 0.6, back + 0.1], 2, '#2f6f9f', detail);
  }
  sign(
    part,
    'WATER CHUTE',
    {
      at: [cx, 9.95, front + 0.32],
      wide: 7.4,
      high: 1.25,
      board: '#24514b',
      size: 0.72,
      both: false,
    },
    detail,
  );
  // Doors at the foot, under a glass awning.
  for (const side of [-1, 1]) {
    part.add('wood', soft([0.85, 2.5, 0.12], 0.03, detail), {
      at: [cx + side * 0.45, 1.3, front + 0.2],
      colour: '#7a3328',
    });
    part.add('gold', new SphereGeometry(0.055, 8, 6), {
      at: [cx + side * 0.12, 1.25, front + 0.29],
      colour: PAINT.gold,
    });
    bar(
      part,
      'metal',
      [cx + side * 1.5, 3.7, front + 0.2],
      [cx + side * 1.5, 2.95, front + 1.7],
      0.03,
      PAINT.iron,
      detail,
    );
  }
  part.add('glass', soft([3.3, 0.06, 1.7], 0.02, detail), {
    at: [cx, 2.92, front + 1.0],
    turn: [0.1, 0, 0],
    colour: '#cfe9ee',
  });
}

const BOATS = [
  { hull: CREAM, band: RED, seat: '#a3322d', beast: 'swan' },
  { hull: '#2f5f57', band: PAINT.gold, seat: '#c98a3a', beast: 'fish' },
] as const;

/** A broad old pleasure boat with four rows of benches, and a golden creature at the bow. */
function boat(kind: number, detail: Detail): Part {
  const part = new Part();
  const look = BOATS[kind] as (typeof BOATS)[number];
  const { length, width, seats } = chute.motion.boat;
  const hull: Hull = {
    length,
    width,
    rim: 0.58,
    keel: -0.24,
    floor: 0.1,
    sheer: [0.34, 0.12],
    ends: [0.22, 0.78],
    taper: [0.27, 0.2],
    square: 3,
    // Boards that overlap, with one band of colour.
    outside: (_, y) =>
      y > 0.3 && y < 0.46 ? look.band : Math.sin(y * 42) > 0.7 ? '#d8ccb0' : look.hull,
    inside: '#c79a62',
    edge: look.band === PAINT.gold ? PAINT.gold : '#8a5a34',
    edgeMaterial: look.band === PAINT.gold ? 'gold' : 'wood',
  };
  if (kind === 1) {
    Object.assign(hull, {
      outside: (_: number, y: number) =>
        y > 0.3 && y < 0.46 ? PAINT.gold : Math.sin(y * 42) > 0.7 ? '#24494a' : look.hull,
    });
  }
  hullOf(part, hull, detail);
  for (const z of [...new Set(seats.map((place) => place.z))]) {
    const { half } = gunwale(hull, z / length + 0.5);
    seat(
      part,
      {
        at: [0, seats[0]?.y ?? 0.5, z],
        width: Math.min(1.8, half * 2 - 0.2),
        back: 0.46,
        colour: look.seat,
        legs: 0.4,
      },
      detail,
    );
    // A bar to hold, in front of every row.
    if (detail < 2) {
      const reach = Math.min(0.86, half - 0.09);
      part.add(
        'gold',
        tube(
          [
            [-reach, 0.55, z - 0.44],
            [-reach + 0.04, 0.86, z - 0.42],
            [0, 0.9, z - 0.42],
            [reach - 0.04, 0.86, z - 0.42],
            [reach, 0.55, z - 0.44],
          ],
          0.025,
          detail === 0 ? 1 : 2,
        ),
        { colour: PAINT.brass },
      );
    }
  }
  const cell = pick(detail, 0.05, 0.08, 0.16);
  const beast =
    look.beast === 'swan'
      ? blend(
          0.06,
          sinew([
            [0, 0.6, -1.95, 0.17],
            [0, 0.95, -2.2, 0.13],
            [0, 1.25, -2.08, 0.09],
            [0, 1.5, -2.02, 0.085],
            [0, 1.56, -2.2, 0.09],
            [0, 1.46, -2.42, 0.04],
          ]),
          egg([0, 0.72, -1.85], [0.3, 0.2, 0.3]),
        )
      : blend(
          0.06,
          sinew([
            [0, 0.62, -1.85, 0.2],
            [0, 1.0, -2.12, 0.21],
            [0, 1.35, -2.08, 0.17],
            [0, 1.5, -2.28, 0.13],
            [0, 1.36, -2.5, 0.06],
          ]),
          egg([0, 1.42, -1.86], [0.03, 0.2, 0.14]),
        );
  part.add(
    'gold',
    sculpt(beast, [-0.45, 0.4, -2.7], [0.45, 1.75, -1.5], cell, () => PAINT.gold),
    {
      colour: PAINT.gold,
    },
  );
  // A stern lamp on a curl of gold.
  bar(part, 'gold', [0, 0.62, 2.12], [0, 1.35, 2.2], 0.035, PAINT.gold, detail);
  part.add('bulb', new SphereGeometry(0.1, pick(detail, 12, 8, 5), pick(detail, 9, 6, 4)), {
    at: [0, 1.44, 2.2],
    colour: PAINT.bulb,
  });
  for (const side of [-1, 1]) {
    if (detail === 2) continue;
    part.add(
      'gloss',
      new TorusGeometry(0.2, 0.055, pick(detail, 8, 6, 4), pick(detail, 22, 12, 7)),
      {
        at: [side * 1.07, 0.32, 1.3],
        turn: [0, Math.PI / 2, 0],
        colour: PAINT.white,
      },
    );
  }
  return part;
}

function site(detail: Detail): Part {
  const part = new Part();
  part.box(
    'matte',
    [24, 0.12, 36],
    { at: [0, 0.03, 0], colour: '#7fae58' },
    pick(detail, 1.3, 2.5, 99),
  );
  // Promenades of pale stone down both sides and across the front.
  const slab = (x: number, z: number, wide: number, deep: number, colour: string) =>
    part.box('matte', [wide - 0.04, 0.05, deep - 0.04], { at: [x, 0.1, z], colour, vary: 0.05 }, 9);
  if (detail < 2) {
    for (let row = 0; row < 24; row++) {
      for (let column = 0; column < 16; column++) {
        const [x, z] = [column * 1.5 - 11.25, row * 1.5 - 17.25];
        const isPath =
          z > 14 || (z < 1 && z > -12.4 && Math.abs(x - ISLAND.x) < 2.4) || (z > -1.2 && z < 0.9);
        if (isPath) slab(x, z, 1.5, 1.5, (row + column) % 2 ? '#e8dcc0' : '#d9c9a5');
      }
    }
  }
  lagoon(part, detail);
  surface(part, way, 1.55, detail, (place) => heightAt(place) > LEVEL + 0.02);
  slopes(part, detail);
  pavilion(part, detail);
  platform(
    part,
    {
      left: -8.6,
      right: 5.4,
      near: 14.62,
      far: 16.75,
      top: DECK,
      front: 17.65,
      ways: [WAY_IN, WAY_OUT],
    },
    detail,
  );
  for (const x of [-8.3, -5.4, -0.6, 5.1])
    lamp(part, [x, DECK, 16.5], 2.3, detail, { colour: '#2f5f57' });
  const flags = [RED, PAINT.cream, COPPER, PAINT.yellow];
  for (const [from, to] of [
    [-8.3, -5.4],
    [-5.4, -0.6],
    [-0.6, 5.1],
  ] as const) {
    bunting(part, [from, DECK + 2.2, 16.5], [to, DECK + 2.2, 16.5], 0.35, flags, detail);
  }
  // Clipped trees in tubs along the path to the doors, and palms at the corners.
  for (const side of [-1, 1]) {
    for (let step = 0; step < 4; step++) {
      const [x, z] = [ISLAND.x + side * 3.1, -1.8 - step * 2.7];
      part.add('gloss', rounded([0.72, 0.6, 0.72], 0.06, detail), {
        at: [x, 0.4, z],
        colour: PAINT.white,
      });
      bar(part, 'wood', [x, 0.6, z], [x, 1.5, z], 0.06, '#6b4527', detail);
      posy(part, [x, 1.35, z], 0.52, detail, undefined, '#3f7a3c');
      posy(part, [x, 2.05, z], 0.34, detail, undefined, '#4a8745');
      posy(part, [x + side * 1.1, 0.08, z + 1.2], 0.42, detail, step % 2 ? '#f2b632' : RED);
    }
  }
  for (const [x, z, tall] of [
    [10.4, 14.6, 5.4],
    [10.6, 5.2, 4.8],
    [9.9, -4.6, 5.6],
    [10.4, -11.0, 5],
  ] as const) {
    tree(part, 'palm', [x, 0.08, z], tall, detail);
    posy(part, [x + 0.45, 0.08, z + 0.3], 0.36, detail, '#f2a0b4');
    posy(part, [x - 0.4, 0.08, z - 0.35], 0.32, detail, '#f2b632');
  }
  fence(part, HALF, [WAY_IN, WAY_OUT], detail);
  archway(part, [WAY_IN, 0, HALF[1]], true, detail);
  archway(part, [WAY_OUT, 0, HALF[1]], false, detail);
  return part;
}

export default {
  build: (detail) => ({
    static: site(detail),
    wave: bowWave(1.15, 1.5, detail),
    ...sprayParts(detail),
    ...foamParts(0.6, detail),
    ...Object.fromEntries(BOATS.map((_, kind) => [`boat-${kind}`, boat(kind, detail)])),
  }),
  shading: 0.55,
  isApart: true,
} satisfies ModelSource;
