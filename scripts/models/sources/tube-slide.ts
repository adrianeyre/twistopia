import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import slide from '../../../src/simulation/content/rides/tube-slide.json' with { type: 'json' };
import { PAINT, archway, bar, beam, bulb, rounded, sheet, tube } from '../kit/fairground.ts';
import { rock, tree } from '../kit/landscape.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';
import { platform } from '../kit/rustic.ts';
import { blend, egg, mirrored, sculpt } from '../kit/sculpt.ts';
import {
  bowWave,
  conveyor,
  foamParts,
  lay,
  runs,
  sprayParts,
  surface,
  waterway,
} from '../kit/waterways.ts';
import {
  LYING,
  basin,
  bunting,
  fence,
  hoopRound,
  lamp,
  posy,
  sign,
} from '../kit/waterways-rides.ts';
import type { Point } from '../kit/waterways-rides.ts';

const HALF = [11.85, 11.85] as const;
const [WAY_IN, WAY_OUT] = [-4.5, 4.5];
const LEVEL = 0.8;
const DECK = 1.02;
/** The slide goes from yellow at the top to blue at the bottom. */
const RAINBOW = [
  '#f6cf3a',
  '#f2a531',
  '#ea6a34',
  '#dc3f5c',
  '#b54aa0',
  '#6a57b8',
  '#2f86c4',
  '#26a5a5',
];
const OCTOPUS = { top: '#7d4fb0', spot: '#a583d2', under: '#f0b9a8' } as const;
/** Where the octopus sits, and which way its face looks. */
const MIDDLE: Point = [-0.4, 0, -0.5];

const way = waterway(slide);
const bottom = way.corner(10);
const isLow = (place: number) => !way.isLift(place) && way.at(place, 0, 0)[1] < LEVEL + 0.12;

/** The smooth trough of the slide: half a pipe with a rolled edge. */
const TROUGH = [
  [-1.3, 0.62],
  [-1.24, 0.72],
  [-1.14, 0.66],
  [-1.08, 0.3],
  [-0.92, -0.04],
  [-0.62, -0.24],
  [0, -0.32],
  [0.62, -0.24],
  [0.92, -0.04],
  [1.08, 0.3],
  [1.14, 0.66],
  [1.24, 0.72],
  [1.3, 0.62],
] as const;
const UNDER = [
  [1.3, 0.62],
  [1.2, 0.3],
  [1.02, -0.1],
  [0.68, -0.34],
  [0, -0.43],
  [-0.68, -0.34],
  [-1.02, -0.1],
  [-1.2, 0.3],
  [-1.3, 0.62],
] as const;

function flume(part: Part, detail: Detail): void {
  const chute = runs(way, (place) => !way.isLift(place) && !isLow(place));
  const step = pick(detail, 0.42, 0.85, 1.7);
  const thin = <T>(list: readonly T[]) => list.filter((_, index) => detail < 2 || index % 2 === 0);
  for (const [from, to] of chute) {
    const pieces = Math.round((to - from) / 2.6);
    for (let piece = 0; piece < pieces; piece++) {
      const [start, end] = [piece, piece + 1].map(
        (index) => from + ((to - from) * index) / pieces,
      ) as [number, number];
      const shade = (piece / pieces) * RAINBOW.length;
      const colour = RAINBOW[Math.floor(shade)] ?? RAINBOW[0] ?? PAINT.yellow;
      const how = { material: 'gloss', colour, step, isSmooth: true } as const;
      lay(part, way, start, end, { ...how, profile: thin(TROUGH) });
      lay(part, way, start, end, { ...how, profile: thin(UNDER) });
      if (detail === 2) continue;
      // The lengths are bolted together at a white collar.
      lay(part, way, end - 0.07, end + 0.07, {
        material: 'gloss',
        colour: PAINT.white,
        step: 1,
        isSmooth: true,
        profile: UNDER.map(([x, y]) => [x * 1.07, y - 0.05] as const),
      });
    }
  }
}

/** Hoops of lights over the back of the slide, and a clear roof where it is quickest. */
function hoops(part: Part, detail: Detail): void {
  const [first, last] = [way.corner(4) + 3, way.corner(5) - 3];
  const count = 7;
  const places = Array.from({ length: count }, (_, index) => first + ((last - first) * index) / 6);
  const late = [way.corner(6) + 3.4, way.corner(7) - 4.6, way.corner(8) + 3.2];
  [...places, ...late].forEach((place, index) => {
    const colour = RAINBOW[(index * 3 + 5) % RAINBOW.length] ?? PAINT.white;
    hoopRound(
      part,
      way,
      place,
      { radius: 1.72, middle: 0.62, thick: 0.085, colour },
      detail === 0 ? 1 : 2,
    );
    for (let light = 0; light < 9; light++) {
      const angle = ((light + 0.5) / 9) * Math.PI;
      const at = way.at(place, Math.cos(angle) * 1.62, 0.62 + Math.sin(angle) * 1.62);
      bulb(part, at, 0.05, detail === 0 ? 1 : 2);
    }
  });
  const arc = Array.from({ length: 9 }, (_, index) => {
    const angle = Math.PI * (0.94 - (index / 8) * 0.88);
    return [Math.cos(angle) * 1.68, 0.62 + Math.sin(angle) * 1.68] as const;
  });
  const [from, to] = [places[1] ?? 0, places[5] ?? 0];
  for (const profile of [arc, [...arc].reverse()]) {
    lay(part, way, from, to, {
      material: 'glass',
      colour: '#bfe9f2',
      step: pick(detail, 1, 2, 4),
      isSmooth: true,
      profile,
    });
  }
}

/** The octopus who holds the slide up, one arm to each part of it. */
function octopus(part: Part, detail: Detail): void {
  const own = new Part();
  const paint = (x: number, y: number, z: number) => {
    const spot = Math.sin(x * 2.9 + 1) * Math.sin(y * 2.6) * Math.sin(z * 2.9 + 2);
    return spot > 0.42 ? OCTOPUS.spot : OCTOPUS.top;
  };
  own.add(
    'gloss',
    sculpt(
      blend(
        0.7,
        egg([0, 6.6, -0.35], [2.05, 2.5, 2.0]),
        egg([0, 3.5, 0], [1.75, 1.7, 1.65]),
        mirrored(egg([0.85, 7.0, 1.2], [0.62, 0.66, 0.5])),
      ),
      [-2.6, 1.4, -2.8],
      [2.6, 9.4, 2.4],
      pick(detail, 0.18, 0.28, 0.7),
      paint,
    ),
  );
  const sides = [pick(detail, 20, 12, 6), pick(detail, 14, 8, 5)] as const;
  for (const side of [-1, 1]) {
    // Its eyes are behind a pair of swimming goggles.
    own.add('gloss', new SphereGeometry(0.42, ...sides), {
      at: [side * 0.82, 7.1, 1.5],
      colour: PAINT.white,
    });
    own.add('gloss', new SphereGeometry(0.22, ...sides), {
      at: [side * 0.8, 7.07, 1.8],
      colour: '#1b1a2c',
    });
    own.add('gloss', new SphereGeometry(0.07, 8, 6), {
      at: [side * 0.8 + 0.09, 7.17, 2.0],
      colour: PAINT.white,
    });
    own.add('gloss', new TorusGeometry(0.58, 0.12, sides[1], pick(detail, 30, 16, 9)), {
      at: [side * 0.84, 7.1, 1.68],
      turn: [0, side * 0.16, 0],
      colour: PAINT.yellow,
    });
  }
  bar(own, 'gloss', [-0.3, 7.15, 1.8], [0.3, 7.15, 1.8], 0.09, PAINT.yellow, detail);
  own.add(
    'cloth',
    tube(
      Array.from({ length: 11 }, (_, index): Point => {
        const angle = (index / 10 - 0.5) * 4.5;
        return [Math.sin(angle) * 2.04, 7.2, -0.35 - Math.cos(angle) * 2.0];
      }),
      0.11,
      detail,
    ),
    { colour: '#2b2f36' },
  );
  // A wide smile.
  own.add(
    'gloss',
    tube(
      Array.from({ length: 9 }, (_, index): Point => {
        const angle = (index / 8 - 0.5) * 1.15;
        return [
          Math.sin(angle) * 1.98,
          5.95 + (index / 4 - 1) ** 2 * 0.28,
          Math.cos(angle) * 1.96 - 0.35,
        ];
      }),
      0.06,
      detail,
    ),
    { colour: '#47265f' },
  );
  // A little rubber ring that has got stuck on its head.
  for (let piece = 0; piece < 8; piece++) {
    own.add('gloss', new TorusGeometry(1.28, 0.3, sides[1], pick(detail, 8, 4, 2), Math.PI / 4), {
      at: [0.12, 8.5, -0.4],
      turn: [Math.PI / 2 + 0.1, 0.12, (piece / 8) * Math.PI * 2],
      colour: piece % 2 ? PAINT.white : '#ea6a34',
    });
  }

  // Each arm runs out along the ground, then rises to curl round a support under the slide.
  const [ox, , oz] = MIDDLE;
  const holds: [place: number, bend: number][] = [];
  for (const [corner, share] of [
    [6, 0.24],
    [6, 0.76],
    [7, 0.5],
    [8, 0.36],
    [8, 0.8],
  ] as const) {
    const [from, to] = [way.corner(corner), way.corner(corner + 1)];
    holds.push([from + (to - from) * share, corner % 2 ? 0.6 : -0.6]);
  }
  const arms: Point[][] = holds.map(([place, bend], index) => {
    const [x, y, z] = way.at(place, 0, -0.72);
    const [dx, dz] = [x - ox, z - oz];
    const far = Math.hypot(dx, dz);
    const [ux, uz] = [dx / far, dz / far];
    const out = (share: number, high: number, aside: number): Point => [
      ux * far * share + uz * aside,
      high,
      uz * far * share - ux * aside,
    ];
    const curl = index % 2 ? 0.7 : -0.7;
    return [
      out(0.12, 2.7, 0),
      out(0.32, 1.1, bend * 0.5),
      out(0.62, 0.5, bend),
      out(0.86, 1.6, bend * 0.7),
      out(1.0, y - 1.3, bend * 0.2),
      out(1.0, y - 0.28, curl * 0.4),
      out(0.98, y - 0.05, curl * 1.5),
      out(0.92, y - 0.5, curl * 2.0),
      out(0.86, y - 0.75, curl * 1.55),
    ];
  });
  // Two that wave.
  arms.push(
    [
      [0.6, 2.9, 0.6],
      [2.2, 1.6, 1.5],
      [3.1, 2.4, 1.9],
      [2.9, 4.0, 2.3],
      [2.3, 5.0, 2.5],
      [2.5, 5.8, 2.4],
      [3.1, 5.9, 2.3],
    ],
    [
      [-0.4, 2.7, 0.8],
      [-1.3, 1.0, 2.2],
      [-2.2, 0.45, 3.0],
      [-3.2, 0.42, 2.9],
      [-3.5, 0.5, 2.1],
      [-2.9, 0.62, 1.8],
    ],
  );
  for (const path of arms) {
    const rows = pick(detail, 44, 22, 7);
    const thick = (along: number) => 0.62 * (1 - along) ** 0.8 + 0.15;
    own.add('gloss', sweep({ path, rows, sides: pick(detail, 14, 8, 4), radius: thick }), {
      colour: paint,
    });
    const end = path.at(-1) as Point;
    own.add('gloss', new SphereGeometry(0.155, sides[1], 6), { at: end, colour: OCTOPUS.top });
    if (detail === 2) continue;
    // Suckers along the side that shows.
    const beads = pick(detail, 13, 7, 0);
    const line = new Part();
    for (let bead = 2; bead < beads; bead++) {
      const place = (bead / beads) * (path.length - 1);
      const [a, b] = [path[Math.floor(place)], path[Math.floor(place) + 1]] as [Point, Point];
      const t = place % 1;
      const size = thick(place / (path.length - 1));
      const [x, y, z] = [0, 1, 2].map(
        (axis) => (a[axis] as number) * (1 - t) + (b[axis] as number) * t,
      ) as Point;
      const away = Math.hypot(x, z) || 1;
      line.add('gloss', new SphereGeometry(size * 0.42, 9, 6), {
        at: [x + (x / away) * size * 0.72, y + size * 0.1, z + (z / away) * size * 0.72],
        colour: OCTOPUS.under,
      });
    }
    own.join(line);
  }
  part.join(own, { at: MIDDLE });
}

/** Steel columns with a cradle, wherever nothing goes underneath. */
function columns(part: Part, detail: Detail): void {
  const spots = Array.from({ length: Math.floor(way.length / 0.5) }, (_, index) =>
    way.at(index * 0.5, 0, 0),
  );
  let last = -9;
  for (let place = 0; place < way.length; place += 0.5) {
    const [x, y, z] = way.at(place, 0, 0);
    if (y < 1.9 || place - last < pick(detail, 4.4, 4.4, 6.5)) continue;
    const isBlocked = spots.some(
      ([px, py, pz]) => py < y - 1.5 && Math.hypot(px - x, pz - z) < 1.9,
    );
    const [ox, , oz] = MIDDLE;
    if (isBlocked || Math.hypot(ox - x, oz - z) < 2.5) continue;
    last = place;
    const drop = way.isLift(place) ? 0.75 : 0.42;
    const top = way.at(place, 0, -drop);
    part.add('gloss', new CylinderGeometry(0.13, 0.17, top[1] - 0.1, pick(detail, 16, 9, 5)), {
      at: [top[0], (top[1] - 0.1) / 2 + 0.06, top[2]],
      colour: PAINT.white,
    });
    part.add('gloss', new CylinderGeometry(0.34, 0.38, 0.2, pick(detail, 16, 9, 5)), {
      at: [top[0], 0.18, top[2]],
      colour: '#2f86c4',
    });
    for (const side of [-1, 1]) {
      const [ax, ay, az] = way.at(place, side * 0.95, -drop + 0.28);
      bar(part, 'gloss', [top[0], top[1] - 0.45, top[2]], [ax, ay, az], 0.075, '#2f86c4', detail);
    }
  }
}

function lift(part: Part, detail: Detail): void {
  const range = runs(way, way.isLift)[0] ?? [0, 0];
  conveyor(part, way, range, { halfWidth: 0.72, under: 0.2 }, detail);
  const step = pick(detail, 1, 2, 4);
  for (const side of [-1, 1]) {
    const rows = [
      [side * 0.78, -0.62],
      [side * 0.78, 0.34],
      [side * 0.92, 0.38],
      [side * 0.96, 0.3],
      [side * 0.96, -0.62],
    ] as const;
    lay(part, way, ...range, {
      material: 'gloss',
      colour: '#2f86c4',
      step,
      board: pick(detail, 1.8, 3.6, 99),
      vary: 0.08,
      profile:
        side > 0
          ? [...rows]
              .reverse()
              .map(([x, y]) => [x, y] as const)
              .reverse()
          : rows,
    });
    lay(part, way, ...range, {
      material: 'gloss',
      colour: '#2f86c4',
      step,
      profile: [...rows].reverse(),
    });
    // A handrail over each side, with a light on every post.
    const count = pick(detail, 8, 8, 4);
    const [from, to] = range;
    for (let post = 0; post <= count; post++) {
      const place = from + ((to - from) * post) / count;
      bar(
        part,
        'metal',
        way.at(place, side * 0.94, 0.3),
        way.at(place, side * 0.94, 1.12),
        0.03,
        PAINT.white,
        detail,
      );
      bulb(part, way.at(place, side * 0.94, 1.18), 0.055, detail);
    }
    for (const high of [0.72, 1.12]) {
      bar(
        part,
        'metal',
        way.at(from, side * 0.94, high),
        way.at(to, side * 0.94, high),
        0.03,
        PAINT.white,
        detail,
      );
    }
  }
  lay(part, way, ...range, {
    material: 'gloss',
    colour: '#26628f',
    step,
    profile: [
      [0.96, -0.62],
      [-0.96, -0.62],
    ],
  });
}

const RINGS = [
  ['#f6cf3a', '#ea6a34'],
  ['#26a5a5', '#fbf6ea'],
  ['#dc3f5c', '#f6cf3a'],
] as const;

/** A long rubber ring for two, with a cushion between them. */
function ring(kind: number, detail: Detail): Part {
  const part = new Part();
  const [colour, stripe] = RINGS[kind] as (typeof RINGS)[number];
  const [rx, rz, thick] = [0.45, 1.05, 0.2];
  const point = (angle: number): readonly [number, number] => {
    // Straight sides, and round ends.
    const [s, c] = [Math.sin(angle), Math.cos(angle)];
    return [Math.sign(s) * Math.abs(s) ** 0.72 * rx, -Math.sign(c) * Math.abs(c) ** 0.85 * rz];
  };
  const lengths = 12;
  const [sides, steps] = [pick(detail, 14, 9, 5), pick(detail, 6, 3, 1)];
  for (let length = 0; length < lengths; length++) {
    part.add(
      'gloss',
      sheet(
        sides,
        steps,
        (u, v) => {
          const angle = ((length + v) / lengths) * Math.PI * 2;
          const [x, z] = point(angle);
          const [ax, az] = point(angle + 0.02);
          const [bx, bz] = point(angle - 0.02);
          const size = Math.hypot(ax - bx, az - bz) || 1;
          const [nx, nz] = [-(az - bz) / size, (ax - bx) / size];
          const about = u * Math.PI * 2;
          const fat = thick * (1 - 0.05 * Math.abs(Math.cos(v * Math.PI)) ** 9);
          const lifted = 0.07 + 0.1 * Math.max(0, -z / rz) ** 4;
          return [
            x - nx * Math.cos(about) * fat,
            lifted + Math.sin(about) * fat,
            z - nz * Math.cos(about) * fat,
          ];
        },
        true,
      ),
      { colour: length % 3 === 1 ? stripe : colour },
    );
  }
  part.add('matte', rounded([0.78, 0.07, 1.9], 0.03, detail), {
    at: [0, -0.1, 0],
    colour: '#2b2f36',
  });
  for (const { y, z } of slide.motion.boat.seats) {
    part.add('gloss', rounded([0.62, y + 0.04, 0.44], 0.07, detail), {
      at: [0, (y - 0.12) / 2, z + 0.04],
      colour: stripe,
    });
    if (detail === 2) continue;
    for (const side of [-1, 1]) {
      part.add('cloth', new TorusGeometry(0.1, 0.02, 6, 12, Math.PI), {
        at: [side * 0.45, 0.25, z - 0.36],
        turn: [0, Math.PI / 2, 0],
        colour: PAINT.white,
      });
    }
  }
  return part;
}

function site(detail: Detail): Part {
  const part = new Part();
  part.box('matte', [24, 0.12, 24], { at: [0, 0.03, 0], colour: '#8dbf74' }, 1.5);
  // Paths of pale rubber paving, in waves of two colours.
  if (detail < 2) {
    for (let row = 0; row < 12; row++) {
      for (let column = 0; column < 12; column++) {
        const [x, z] = [column * 2 - 11, row * 2 - 11];
        const isSand = Math.hypot(x - MIDDLE[0], z - MIDDLE[2]) < 6.4 || z > 6;
        if (!isSand) continue;
        part.box(
          'matte',
          [1.95, 0.03, 1.95],
          {
            at: [x, 0.1, z],
            colour: (row + column) % 2 ? '#e9d9ae' : '#dfca94',
            vary: 0.04,
          },
          9,
        );
      }
    }
  }
  for (const range of runs(way, isLow)) {
    basin(
      part,
      way,
      range,
      { half: 1.0, level: LEVEL, wall: '#2a7fb0', tile: '#63bcd4', coping: PAINT.white },
      detail,
    );
  }
  surface(part, way, 0.99, detail);
  flume(part, detail);
  hoops(part, detail);
  lift(part, detail);
  columns(part, detail);
  octopus(part, detail);
  platform(
    part,
    {
      left: -6.8,
      right: 6.8,
      near: 9.65,
      far: 10.7,
      top: DECK,
      front: 11.65,
      ways: [WAY_IN, WAY_OUT],
    },
    detail,
  );
  // The sign stands over the station, between two posts like sticks of rock.
  for (const side of [-1, 1]) {
    for (let band = 0; band < 7; band++) {
      part.add('gloss', new CylinderGeometry(0.1, 0.1, 0.44, pick(detail, 14, 9, 5)), {
        at: [side * 2.5, DECK + 0.22 + band * 0.44, 10.6],
        colour: band % 2 ? PAINT.white : '#dc3f5c',
      });
    }
    part.add(
      'gloss',
      new TorusGeometry(0.25, 0.1, pick(detail, 10, 6, 4), pick(detail, 24, 14, 8)),
      {
        at: [side * 2.5, DECK + 3.38, 10.6],
        colour: PAINT.yellow,
      },
    );
    lamp(part, [side * 6.5, DECK, 10.5], 2, detail, { colour: '#2f86c4' });
    bunting(
      part,
      [side * 2.6, DECK + 2.9, 10.6],
      [side * 6.5, DECK + 2, 10.5],
      0.25,
      RAINBOW,
      detail,
    );
  }
  sign(
    part,
    'TUBE SLIDE',
    { at: [0, DECK + 2.6, 10.62], wide: 4.8, high: 0.86, board: '#6a3f98', size: 0.44, both: true },
    detail,
  );
  // Palms, rocks and flowers in the corners.
  for (const [x, z, tall] of [
    [8.7, 10.2, 5.2],
    [8.2, 1.2, 4.2],
    [-8.0, 3.6, 3.8],
    [-7.6, -8.0, 3.6],
    [2.0, -8.0, 2.9],
  ] as const) {
    tree(part, 'palm', [x, 0.08, z], tall, detail);
    [
      [0.7, 0.3],
      [-0.6, 0.5],
      [0.1, -0.7],
    ].forEach(([dx = 0, dz = 0], index) => {
      if (index === 2) {
        rock(part, [x + dx, 0.12, z + dz], 0.42, detail, ['#b9ad95', '#d6cbb2']);
      } else {
        const flower = index ? '#f2b632' : '#dc3f5c';
        posy(part, [x + dx, 0.08, z + dz], 0.4, detail, flower);
      }
    });
  }
  // Spare rings on a peg by the way out.
  beam(part, [9.6, 0, 7.6], [9.6, 2.0, 7.6], 0.16, PAINT.white, 0.04);
  RINGS.forEach(([colour], index) => {
    part.add(
      'gloss',
      new TorusGeometry(0.42, 0.16, pick(detail, 10, 7, 4), pick(detail, 26, 16, 8)),
      {
        at: [9.6, 0.26 + index * 0.31, 7.6],
        turn: LYING,
        colour,
      },
    );
  });
  // A tall wave of foam where the slide meets the pool.
  const [sx, sy, sz] = way.at(bottom + 1.2, 0, 0);
  for (const side of [-1, 1]) {
    part.add('matte', new SphereGeometry(0.3, pick(detail, 10, 7, 5), 4), {
      at: [sx + side * 0.72, sy, sz],
      size: [0.8, 0.2, 2.4],
      colour: '#eef8f8',
    });
  }
  fence(part, HALF, [WAY_IN, WAY_OUT], detail);
  archway(part, [WAY_IN, 0, HALF[1]], true, detail);
  archway(part, [WAY_OUT, 0, HALF[1]], false, detail);
  return part;
}

export default {
  build: (detail) => ({
    static: site(detail),
    wave: bowWave(0.75, 0.85, detail),
    ...sprayParts(detail),
    ...foamParts(0.4, detail),
    ...Object.fromEntries(RINGS.map((_, kind) => [`boat-${kind}`, ring(kind, detail)])),
  }),
  shading: 0.55,
  isApart: true,
} satisfies ModelSource;
