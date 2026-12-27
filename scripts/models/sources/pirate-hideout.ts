import { Color, ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import type { BufferGeometry, Vector3 } from 'three';
import {
  PAINT,
  archway,
  bar,
  barrel,
  lantern,
  lathe,
  rounded,
  sheet,
  tube,
} from '../kit/fairground.ts';
import { cutout, polygon } from '../kit/buildings.ts';
import { bones, character, skull } from '../kit/figures.ts';
import type { Costume } from '../kit/figures.ts';
import { boulder, bump, faceted, fern, palm, rockFace, rope } from '../kit/scenery.ts';
import { lettering } from '../kit/letters.ts';
import { darkness, definitionFor, lightUp, partitions, pierced } from '../kit/rooms.ts';
import type { Lamp } from '../kit/rooms.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource, Parts } from '../kit/part.ts';
import { frontRuns, logFence } from '../kit/station.ts';
import { ball, blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';

type Point = [number, number, number];
type Flat = [number, number];

const { motion, interior } = definitionFor('pirate-hideout', 'walk-through');

const ROCK = '#9a8a72';
const DARK_ROCK = '#6d6152';
const SAND = '#d9bd86';
const GRASS = '#6f9a4a';
const OAK = '#7d5534';
const DARK_OAK = '#563820';
const FLOOR = 0.1;
const FRONT = 4.15;
const WAYS = [-4.5, 4.5] as const;
const DOORS = [-4.8, 4.8] as const;
const TOP = 4.3;

const LAMPS: readonly Lamp[] = [
  { at: [-4.6, 3.1, 1.6], colour: '#ffc070', reach: 6, power: 1.15 },
  { at: [-7.2, 2.6, 2.6], colour: '#ffb060', reach: 4, power: 0.7 },
  { at: [-5.6, 3.0, -1.8], colour: '#ffb866', reach: 5.4, power: 1.05 },
  { at: [-3.0, 0.9, -6.4], colour: '#4fe0d8', reach: 5, power: 1 },
  { at: [-3.0, 3.6, -8.2], colour: '#8fd8ff', reach: 4.6, power: 0.8 },
  { at: [-7.4, 2.8, -6.6], colour: '#ffb866', reach: 4.2, power: 0.9 },
  { at: [4.2, 2.6, -6.6], colour: '#ffd45a', reach: 5.4, power: 1.35 },
  { at: [7.2, 3.0, -5.4], colour: '#ffb050', reach: 4.4, power: 0.9 },
  { at: [5.6, 3.2, -1.2], colour: '#ffc885', reach: 5.4, power: 1.1 },
  { at: [3.6, 3.1, 2.6], colour: '#ffc070', reach: 5.4, power: 1.1 },
  { at: [7.4, 2.6, 2.4], colour: '#ffb060', reach: 4, power: 0.8 },
  { at: [-0.1, 3.0, -1.4], colour: '#ffbe6a', reach: 5.2, power: 1.15 },
  { at: [-0.1, 2.8, 2.6], colour: '#ffb866', reach: 4, power: 0.8 },
];
const AMBIENT = '#aaa6b4';
const lit = (part: Part, at: Point): Part => lightUp(part, LAMPS, AMBIENT, at);

const stone =
  (light: string, dark: string) =>
  (x: number, y: number, z: number): Color =>
    new Color(bump(x * 0.8, y * 1.4, z * 0.8) > -0.1 ? light : dark).multiplyScalar(
      1 + 0.18 * bump(x * 1.9 + z, y * 3.1, z * 1.6),
    );
const CAVE = stone('#a89478', '#8a7862');

/** A flame, for torches and fires. */
const flame = (): BufferGeometry =>
  lathe(
    [
      [0, 0],
      [0.09, 0.08],
      [0.06, 0.24],
      [0, 0.42],
    ],
    8,
  );

function torch(part: Part, [x, y, z]: Point, out: Flat, detail: Detail): void {
  bar(part, 'wood', [x, y - 0.5, z], [x + out[0], y, z + out[1]], 0.04, DARK_OAK, 1);
  part.add('metal', new CylinderGeometry(0.09, 0.05, 0.12, pick(detail, 10, 6, 4)), {
    at: [x + out[0], y, z + out[1]],
    colour: '#3a3230',
  });
  part.add('bulb', flame(), { at: [x + out[0], y + 0.03, z + out[1]], colour: '#ff9a3c' });
}

/** Coins heaped up, with a few standing out from the heap. */
function hoard(part: Part, [x, y, z]: Point, [wide, high, deep]: Point, detail: Detail): void {
  part.add(
    'gold',
    faceted(
      sheet(
        pick(detail, 26, 14, 8),
        pick(detail, 9, 5, 3),
        (u, v): Point => {
          const angle = u * Math.PI * 2;
          const rough = 1 + 0.1 * bump(Math.sin(angle) * 5, v * 7, Math.cos(angle) * 5);
          return [
            Math.sin(angle) * v * wide * rough,
            high * (1 - v ** 1.5) * (0.9 + 0.1 * rough),
            Math.cos(angle) * v * deep * rough,
          ];
        },
        true,
      ),
    ),
    { at: [x, y, z], colour: '#f0b93c' },
  );
  const count = pick(detail, 46, 14, 0);
  for (let coin = 0; coin < count; coin++) {
    const angle = coin * 2.4;
    const v = 0.25 + 0.72 * ((coin * 0.618) % 1);
    part.add('gold', new CylinderGeometry(0.055, 0.055, 0.014, detail === 0 ? 10 : 6), {
      at: [
        x + Math.sin(angle) * v * wide,
        y + high * (1 - v ** 1.5) + 0.03,
        z + Math.cos(angle) * v * deep,
      ],
      turn: [Math.sin(coin * 3) * 0.7, 0, Math.cos(coin * 5) * 0.7],
      colour: coin % 3 ? '#ffd45a' : '#f7c23e',
    });
  }
  if (detail === 2) return;
  for (let gem = 0; gem < 7; gem++) {
    const angle = gem * 2.4 + 1;
    const v = 0.35 + 0.08 * gem;
    part.add('gloss', faceted(new SphereGeometry(0.075, 6, 4)), {
      at: [
        x + Math.sin(angle) * v * wide,
        y + high * (1 - v ** 1.5) + 0.06,
        z + Math.cos(angle) * v * deep,
      ],
      colour: ['#d92b4b', '#2fb673', '#3c7be0', '#a24fd0'][gem % 4] as string,
    });
  }
}

/** The box of a treasure chest, 1.3 m wide. Its lid is another part. */
function chest(part: Part, [x, y, z]: Point, size: number, detail: Detail, turn = 0): void {
  const box = new Part();
  box.add('wood', rounded([1.3, 0.6, 0.8], 0.03, detail), { at: [0, 0.3, 0], colour: OAK });
  for (const across of [-0.55, 0, 0.55])
    box.add('gold', rounded([0.1, 0.63, 0.84], 0.02, detail), {
      at: [across, 0.3, 0],
      colour: PAINT.gold,
    });
  for (const up of [0.05, 0.57])
    box.add('gold', rounded([1.34, 0.07, 0.84], 0.02, detail), {
      at: [0, up, 0],
      colour: PAINT.gold,
    });
  box.box('gold', [0.2, 0.22, 0.04], { at: [0, 0.46, 0.43], colour: '#ffd45a' });
  part.join(box, { at: [x, y, z], turn: [0, turn, 0], size });
}

/** The rounded lid of the chest, hinged along its back edge. */
function lid(part: Part, detail: Detail): void {
  const round = pick(detail, 12, 8, 4);
  for (const [radius, wide, colour, at] of [
    [0.4, 1.3, OAK, 0],
    [0.425, 0.1, PAINT.gold, -0.55],
    [0.425, 0.1, PAINT.gold, 0],
    [0.425, 0.1, PAINT.gold, 0.55],
  ] as const)
    part.add(
      colour === OAK ? 'wood' : 'gold',
      new CylinderGeometry(radius, radius, wide, round, 1, false, 0, Math.PI),
      {
        at: [at, 0, 0.4],
        turn: [0, 0, Math.PI / 2],
        colour,
      },
    );
  part.box('cloth', [1.26, 0.02, 0.76], { at: [0, 0.01, 0.4], colour: '#8e1f2c' });
}

/** A map of the island, pinned to a wall and facing +Z. */
function chart(part: Part, at: Point, turn: number, detail: Detail): void {
  const map = new Part();
  map.box('matte', [1.5, 1.05, 0.02], { colour: '#ecd9a8' });
  map.add(
    'matte',
    cutout(
      polygon([
        [-0.5, -0.1],
        [-0.3, 0.25],
        [0.05, 0.2],
        [0.25, 0.36],
        [0.52, 0.1],
        [0.42, -0.25],
        [0.05, -0.18],
        [-0.25, -0.34],
      ]),
      0.012,
      detail,
    ),
    { at: [0, 0, 0.012], colour: '#8fae62' },
  );
  if (detail < 2) {
    for (let dash = 0; dash < 6; dash++)
      map.box('matte', [0.07, 0.02, 0.01], {
        at: [-0.36 + dash * 0.11, -0.05 + Math.sin(dash) * 0.07, 0.034],
        turn: [0, 0, Math.cos(dash) * 0.6],
        colour: '#7a2d28',
      });
    for (const lean of [-1, 1])
      map.box('matte', [0.17, 0.035, 0.01], {
        at: [0.33, 0.08, 0.036],
        turn: [0, 0, (lean * Math.PI) / 4],
        colour: '#c0281f',
      });
  }
  part.join(map, { at, turn: [0, turn, 0] });
}

/** Two cutlasses crossed behind a round shield, on a wall. They face +Z. */
function swords(part: Part, at: Point, turn: number, detail: Detail): void {
  const arms = new Part();
  for (const lean of [-1, 1]) {
    const blade = Array.from({ length: 6 }, (_, index): Point => {
      const share = index / 5;
      return [lean * (0.55 - share * 1.15), -0.45 + share * 1.0 + 0.1 * share * share, 0.03];
    });
    arms.add('metal', tube(blade, 0.024, detail), { colour: '#dfe4ea' });
    arms.add('gold', new TorusGeometry(0.08, 0.016, 6, pick(detail, 14, 8, 5)), {
      at: [lean * 0.55, -0.45, 0.05],
      colour: PAINT.gold,
    });
  }
  arms.add('wood', new CylinderGeometry(0.3, 0.3, 0.07, pick(detail, 26, 14, 8)), {
    at: [0, 0.05, 0.07],
    turn: [Math.PI / 2, 0, 0],
    colour: '#a83232',
  });
  arms.add('gold', new TorusGeometry(0.3, 0.035, 6, pick(detail, 26, 14, 8)), {
    at: [0, 0.05, 0.09],
    colour: PAINT.gold,
  });
  skull(arms, [0, -0.08, 0.05], 0.3, detail, '#f1ece0');
  part.join(arms, { at, turn: [0, turn, 0] });
}

/** A cannon on a ship's carriage, pointing along +Z. */
function cannon(part: Part, at: Point, turn: number, size: number, detail: Detail): void {
  const gun = new Part();
  gun.add(
    'metal',
    lathe(
      [
        [0, -0.75],
        [0.07, -0.72],
        [0.05, -0.64],
        [0.2, -0.58],
        [0.21, -0.3],
        [0.18, -0.28],
        [0.17, 0.3],
        [0.13, 0.32],
        [0.12, 0.75],
        [0.17, 0.8],
        [0.16, 0.9],
        [0.09, 0.9],
        [0.08, 0.6],
        [0, 0.6],
      ],
      pick(detail, 18, 11, 7),
    ),
    { at: [0, 0.62, 0.05], turn: [Math.PI / 2 - 0.12, 0, 0], colour: '#3b3f45' },
  );
  for (const side of [-1, 1]) {
    gun.add('wood', rounded([0.1, 0.36, 1.1], 0.03, detail), {
      at: [side * 0.25, 0.36, -0.1],
      colour: '#8a3a28',
    });
    for (const z of [-0.5, 0.3])
      gun.add('wood', new CylinderGeometry(0.16, 0.16, 0.09, pick(detail, 14, 9, 6)), {
        at: [side * 0.35, 0.16, z],
        turn: [0, 0, Math.PI / 2],
        colour: DARK_OAK,
      });
  }
  gun.box('wood', [0.5, 0.12, 1.0], { at: [0, 0.24, -0.1], colour: '#8a3a28' });
  part.join(gun, { at, turn: [0, turn, 0], size });
}

/** A wall of cave rock on each side of a solid wall, uneven and flat-faced. */
function caveWall(part: Part, a: Flat, b: Flat, high: number, thick: number, detail: Detail): void {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]) + thick;
  const isAlongX = a[1] === b[1];
  const [mx, mz] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const columns = Math.max(1, Math.round(long / pick(detail, 0.42, 0.85, 2)));
  for (const side of [-1, 1])
    part.add(
      'matte',
      rockFace(
        columns,
        pick(detail, 8, 4, 2),
        (u, v): Point => {
          const along = (u - 0.5) * long;
          const y = FLOOR + (1 - v) * (high - FLOOR);
          const [wx, wz] = isAlongX ? [mx + along, mz] : [mx, mz + along];
          // Flat where walls meet and at doorways, so that no gap ever opens.
          const calm = Math.min(1, (long / 2 - Math.abs(along)) / 0.4);
          const out =
            side *
            (thick / 2 + 0.01 + calm * Math.max(0, 0.05 + 0.07 * bump(wx * 2, y * 2, wz * 2)));
          return isAlongX ? [wx, y, wz + out] : [wx + out, y, wz];
        },
        isAlongX ? side > 0 : side < 0,
      ),
      { colour: CAVE },
    );
}

/** Points of rock hanging from the roof. */
function spikes(part: Part, detail: Detail): void {
  for (let spike = 0; spike < pick(detail, 90, 40, 0); spike++) {
    const x = -8.3 + ((spike * 0.7548) % 1) * 16.6;
    const z = -8.4 + ((spike * 0.5698) % 1) * 12;
    const long = 0.3 + 0.75 * ((spike * 0.618) % 1) ** 2;
    part.add('matte', faceted(new ConeGeometry(0.09 + long * 0.13, long, 6)), {
      at: [x, TOP - long / 2 + 0.02, z],
      turn: [Math.PI, spike, 0],
      colour: CAVE,
    });
  }
}

function inside(detail: Detail): Part {
  const part = new Part();
  const [from, to] = [interior?.from, interior?.to] as [Point, Point];
  const step = pick(detail, 0.55, 1.1, 3);
  const flat = (
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    y: (x: number, z: number) => number,
    colour: string | ((x: number, y: number, z: number) => Color),
    isDown = false,
    material: 'matte' | 'gloss' = 'matte',
  ) =>
    part.add(
      material,
      faceted(
        sheet(
          Math.round((x1 - x0) / step),
          Math.round((z1 - z0) / step),
          (u, v) => {
            const [x, z] = [x0 + u * (x1 - x0), z1 - v * (z1 - z0)];
            return [x, y(x, z), z];
          },
          isDown,
        ),
      ),
      { colour },
    );
  flat(
    from[0],
    from[2],
    to[0],
    to[2],
    (x, z) => TOP + 0.02 - 0.12 * (bump(x * 1.7, 2, z * 1.7) + 1),
    CAVE,
    true,
  );
  const sand = (x: number, _y: number, z: number) =>
    new Color(SAND).multiplyScalar(0.92 + 0.12 * bump(x * 2.1, 0, z * 2.1));
  flat(from[0], from[2], -5.2, to[2], () => FLOOR, sand);
  flat(-5.2, -4, -2, to[2], () => FLOOR, sand);
  flat(-0.8, from[2], 1.8, -4, () => FLOOR, sand);
  flat(1.8, from[2], to[0], -3.4, () => FLOOR, sand);
  flat(1.8, 0.8, to[0], to[2], () => FLOOR, sand);
  // The water under the bridge, lit from below.
  flat(
    -5.2,
    from[2],
    -0.8,
    -4,
    (x, z) => FLOOR + 0.02 + 0.03 * bump(x * 4, 0, z * 4),
    (x, _y, z) => new Color(bump(x * 3, 1, z * 3) > 0.1 ? '#3fc7c4' : '#1f8f9c'),
    false,
    'gloss',
  );
  // Boards on the floors of the tavern and the deck.
  for (const [x0, z0, x1, z1] of [
    [-1.9, -3.9, 1.7, 3.8],
    [1.9, -3.3, 8.6, 0.7],
  ] as const) {
    const count = Math.round((x1 - x0) / pick(detail, 0.3, 0.6, 1.2));
    for (let plank = 0; plank < count; plank++)
      part.box(
        'wood',
        [(x1 - x0) / count - 0.015, 0.1, z1 - z0],
        {
          at: [x0 + ((plank + 0.5) / count) * (x1 - x0), FLOOR - 0.045, (z0 + z1) / 2],
          colour: OAK,
          vary: 0.16,
        },
        pick(detail, 0.9, 1.6, 4),
      );
  }

  const tall = motion.walls.filter(
    ({ from: a, to: b, top }) => top === undefined && (a[0] !== b[0] || a[1] !== b[1]),
  );
  partitions(part, { ...motion, walls: tall }, 'matte', DARK_ROCK, 9);
  for (const { from: a, to: b } of tall)
    caveWall(part, a as Flat, b as Flat, TOP, motion.wall.thick, detail);
  spikes(part, detail);

  // Timbers that hold up every doorway in the rock.
  for (const [x, z, isAlongX, wide] of [
    [-6.6, 0.4, true, 1.8],
    [-6.6, -4, true, 1.8],
    [-2, 2.1, false, 2.6],
    [1.8, -6.4, false, 1.8],
    [6.4, -3.4, true, 1.8],
    [3.4, 0.8, true, 1.8],
  ] as const) {
    const place = (along: number, y: number): Point =>
      isAlongX ? [x + along, y, z] : [x, y, z + along];
    for (const side of [-1, 1])
      part.add('wood', rounded([0.22, 2.75, 0.22], 0.03, detail), {
        at: place(side * (wide / 2 - 0.13), 1.45),
        size: [isAlongX ? 0.7 : 2.3, 1, isAlongX ? 2.3 : 0.7],
        colour: DARK_OAK,
      });
    part.add(
      'wood',
      rounded(isAlongX ? [wide + 0.3, 0.26, 0.56] : [0.56, 0.26, wide + 0.3], 0.04, detail),
      { at: place(0, 2.85), colour: OAK },
    );
    // Rock above the beam, up to the roof.
    part.box(
      'matte',
      isAlongX ? [wide, TOP - 2.95, 0.4] : [0.4, TOP - 2.95, wide],
      { at: place(0, (TOP + 2.95) / 2), colour: CAVE },
      0.5,
    );
  }

  hall(part, detail);
  bunks(part, detail);
  bridge(part, detail);
  vault(part, detail);
  deck(part, detail);
  tavern(part, detail);
  wayOut(part, detail);
  return lightUp(part, LAMPS, AMBIENT);
}

function hall(part: Part, detail: Detail): void {
  for (const [x, z, size] of [
    [-8.05, 3.3, 1],
    [-7.35, 3.35, 0.85],
    [-8.1, 2.55, 0.85],
  ] as const)
    barrel(part, [x, FLOOR, z], size, detail);
  barrel(part, [-7.95, FLOOR + 0.85, 3.05], 0.8, detail);
  chart(part, [-4.3, 1.9, 0.77], 0, detail);
  torch(part, [-3.1, 2.3, 0.66], [0, 0.14], detail);
  torch(part, [-8.46, 2.3, 1.5], [0.14, 0], detail);
  // A perch for the parrot.
  bar(part, 'wood', [-2.75, 0.1, 3.3], [-2.75, 1.6, 3.3], 0.04, DARK_OAK, detail);
  bar(part, 'wood', [-2.75, 1.6, 3.4], [-2.75, 1.6, 2.7], 0.035, OAK, detail);
  skull(part, [-3.4, FLOOR, 3.4], 0.32, detail);
}

function bunks(part: Part, detail: Detail): void {
  // Two posts for each hammock, and a stack of powder kegs.
  for (const x of [-5.35, -2.65])
    bar(part, 'wood', [x, 0.1, -1.2], [x, 3, -1.2], 0.09, DARK_OAK, detail);
  for (const [x, y, z] of [
    [-3.55, 0, -3.35],
    [-2.95, 0, -3.3],
    [-3.25, 0.72, -3.3],
  ] as const)
    barrel(part, [x, FLOOR + y, z], 0.8, detail);
  torch(part, [-8.46, 2.3, -1.8], [0.14, 0], detail);
  chest(part, [-8.1, FLOOR, 0.0 - 0.5], 0.7, detail, Math.PI / 2);
  swords(part, [-8.4, 1.9, -3.1], Math.PI / 2, detail);
}

/** Posts and ropes for the bridge. Its boards are parts that rise and fall. */
function bridge(part: Part, detail: Detail): void {
  for (const [low, high, from, to] of [
    [0.1, 0.6, -6.2, -5.2],
    [0.6, 0.1, -0.8, 0.2],
  ] as const) {
    const steps = 4;
    for (let step = 0; step < steps; step++)
      part.box('wood', [(to - from) / steps + 0.02, 0.1, 1.3], {
        at: [
          from + ((step + 0.5) / steps) * (to - from),
          low + ((step + 0.5) / steps) * (high - low) - 0.045,
          -6.4,
        ],
        turn: [0, 0, Math.atan2(high - low, to - from)],
        colour: OAK,
        vary: 0.15,
      });
  }
  for (const x of [-5.2, -0.8])
    for (const z of [-7.12, -5.68]) {
      bar(part, 'wood', [x, 0.05, z], [x, 1.75, z], 0.09, DARK_OAK, detail);
      part.add('cloth', new TorusGeometry(0.1, 0.03, 6, 12), {
        at: [x, 1.5, z],
        turn: [Math.PI / 2, 0, 0],
        colour: '#c9a66b',
      });
    }
  for (const z of [-7.12, -5.68]) {
    const curve = (low: number, sag: number): Point[] =>
      Array.from({ length: 7 }, (_, index) => {
        const share = index / 6;
        return [-5.2 + share * 4.4, low - sag * 4 * share * (1 - share), z];
      });
    rope(part, curve(1.5, 0.16), 0.03, detail);
    rope(part, curve(1.05, 0.12), 0.022, detail);
    if (detail < 2)
      for (let tie = 1; tie < 9; tie++) {
        const share = tie / 9;
        const x = -5.2 + share * 4.4;
        bar(
          part,
          'cloth',
          [x, 1.5 - 0.64 * share * (1 - share), z],
          [x, 0.62, z],
          0.012,
          '#c9a66b',
          2,
        );
      }
  }
  for (const [x, z, size] of [
    [-4.9, -8.3, 0.5],
    [-1.1, -8.4, 0.45],
    [-4.8, -4.4, 0.4],
    [-1.3, -4.4, 0.42],
  ] as const)
    boulder(part, [x, 0, z], [size, size * 0.9, size * 0.7], ROCK, detail);
  // Crystals that light the water.
  if (detail < 2)
    for (let crystal = 0; crystal < 14; crystal++) {
      const x = -4.9 + ((crystal * 0.618) % 1) * 3.9;
      part.add('glow', faceted(new ConeGeometry(0.06 + (crystal % 3) * 0.02, 0.45, 5)), {
        at: [x, 0.25 + (crystal % 4) * 0.5, -8.42],
        turn: [0.6, 0, Math.sin(crystal * 2) * 0.6],
        colour: crystal % 2 ? '#5fe8e0' : '#7ab8ff',
      });
    }
  torch(part, [-8.46, 2.3, -6.4], [0.14, 0], detail);
}

function vault(part: Part, detail: Detail): void {
  chest(part, [4.0, 0.38, -8.02], 1, detail);
  hoard(part, [4.0, 0.7, -7.95], [0.6, 0.38, 0.35], detail);
  hoard(part, [4.0, FLOOR, -7.75], [1.0, 0.5, 0.55], detail);
  hoard(part, [2.7, FLOOR, -8.15], [0.55, 0.45, 0.3], detail);
  hoard(part, [5.6, FLOOR, -8.15], [0.75, 0.55, 0.32], detail);
  hoard(part, [8.1, FLOOR, -8.1], [0.45, 0.6, 0.4], detail);
  hoard(part, [2.45, FLOOR, -4.2], [0.35, 0.3, 0.35], detail);
  // A great gold throne, whose owner is standing in front of it.
  part.add('wood', rounded([1.1, 0.52, 1.5], 0.05, detail), {
    at: [8.0, 0.36, -5.4],
    colour: DARK_OAK,
  });
  part.add('gold', rounded([0.16, 1.9, 1.1], 0.06, detail), {
    at: [8.42, 1.5, -5.4],
    colour: PAINT.gold,
  });
  part.add('cloth', rounded([0.1, 1.5, 0.84], 0.05, detail), {
    at: [8.34, 1.45, -5.4],
    colour: '#8e1f2c',
  });
  skull(part, [8.3, 2.35, -5.4], 0.42, detail, '#f0c95a');
  for (const [z, x] of [
    [-7.2, 0.4],
    [-3.9, 0.4],
  ] as const) {
    part.add(
      'gold',
      lathe(
        [
          [0, 0],
          [0.14, 0],
          [0.05, 0.08],
          [0.05, 0.9],
          [0.16, 1.0],
          [0.13, 1.06],
          [0, 1.02],
        ],
        pick(detail, 14, 9, 5),
      ),
      { at: [8.7 - x, FLOOR, z], colour: PAINT.gold },
    );
    part.add('bulb', flame(), { at: [8.7 - x, FLOOR + 1.02, z], size: 0.8, colour: '#ffb04a' });
  }
  torch(part, [6.9, 2.4, -8.46], [0, 0.14], detail);
  torch(part, [2.7, 2.4, -8.46], [0, 0.14], detail);
}

/** Part of a ship's deck, built into the cave, with a painted sea beyond it. */
function deck(part: Part, detail: Detail): void {
  const back = -3.17;
  part.box('matte', [3.2, 1.7, 0.03], { at: [3.75, 1.95, back + 0.05], colour: '#f7b267' }, 0.6);
  part.add('bulb', new CylinderGeometry(0.34, 0.34, 0.02, pick(detail, 26, 14, 8)), {
    at: [3.1, 2.05, back + 0.07],
    turn: [Math.PI / 2, 0, 0],
    colour: '#ffe39a',
  });
  for (const [z, high, colour, start] of [
    [0.1, 0.72, '#2c6f9c', 0],
    [0.19, 0.5, '#3c8fb8', 2],
  ] as const) {
    const count = pick(detail, 40, 22, 10);
    const points: Flat[] = [
      [1.6, 0],
      [-1.6, 0],
    ];
    for (let point = 0; point <= count; point++)
      points.push([
        -1.6 + (point / count) * 3.2,
        high + 0.05 * Math.sin(point * (40 / count) * 1.1 + start),
      ]);
    part.add('gloss', cutout(polygon(points), 0.02, detail, 1), {
      at: [3.75, 1.1, back + z],
      colour,
    });
  }
  for (const [x, y, w, h] of [
    [3.75, 1.05, 3.5, 0.16],
    [3.75, 2.86, 3.5, 0.16],
    [2.08, 1.95, 0.16, 1.8],
    [5.42, 1.95, 0.16, 1.8],
  ] as const)
    part.add('wood', rounded([w, h, 0.34], 0.03, detail), {
      at: [x, y, back + 0.15],
      colour: DARK_OAK,
    });
  cannon(part, [4.4, FLOOR, -2.0], Math.PI, 0.85, detail);
  if (detail < 2)
    for (const [x, y, z] of [
      [5.15, 0, -2.6],
      [5.4, 0, -2.6],
      [5.28, 0, -2.38],
      [5.28, 0.2, -2.53],
    ] as const)
      part.add('metal', new SphereGeometry(0.125, 14, 10), {
        at: [x, FLOOR + 0.125 + y, z],
        colour: '#34383e',
      });
  // The stand for the wheel, on the far wall.
  part.add('wood', rounded([0.34, 1.1, 0.4], 0.04, detail), {
    at: [8.35, 0.62, -1.3],
    colour: OAK,
  });
  part.add('gold', new CylinderGeometry(0.05, 0.05, 0.42, 12), {
    at: [8.28, 1.45, -1.3],
    turn: [0, 0, Math.PI / 2],
    colour: PAINT.gold,
  });
  torch(part, [2.04, 2.3, -0.6], [0.14, 0], detail);
  swords(part, [2.12, 1.9, -1.9], Math.PI / 2, detail);
  swords(part, [8.38, 1.9, 0.0], -Math.PI / 2, detail);
  rope(
    part,
    [
      [2.05, 3.6, -3.0],
      [4.5, 3.0, -2.6],
      [8.45, 3.7, -2.9],
    ],
    0.035,
    detail,
  );
}

function tavern(part: Part, detail: Detail): void {
  part.add('wood', new CylinderGeometry(0.72, 0.72, 0.08, pick(detail, 26, 14, 8)), {
    at: [-0.1, 0.92, -1.6],
    colour: OAK,
  });
  part.add('wood', new CylinderGeometry(0.14, 0.3, 0.82, pick(detail, 14, 8, 5)), {
    at: [-0.1, 0.5, -1.6],
    colour: DARK_OAK,
  });
  part.add('matte', new CylinderGeometry(0.04, 0.05, 0.2, 10), {
    at: [-0.05, 1.05, -1.65],
    colour: '#f3e9cf',
  });
  part.add('bulb', flame(), { at: [-0.05, 1.14, -1.65], size: 0.36, colour: '#ffc05a' });
  if (detail < 2) {
    for (let card = 0; card < 7; card++)
      part.box('matte', [0.1, 0.006, 0.15], {
        at: [-0.35 + (card % 4) * 0.17, 0.967, -1.85 + Math.floor(card / 4) * 0.55],
        turn: [0, card * 1.3, 0],
        colour: card % 3 ? '#fbf6e8' : '#c0392b',
      });
    for (const [x, z] of [
      [0.35, -1.45],
      [-0.55, -1.35],
    ] as const) {
      part.add('metal', new CylinderGeometry(0.06, 0.07, 0.17, 12), {
        at: [x, 1.05, z],
        colour: '#b9bec4',
      });
      part.add('metal', new TorusGeometry(0.05, 0.012, 6, 12), {
        at: [x + 0.08, 1.05, z],
        colour: '#b9bec4',
      });
    }
  }
  hoard(part, [0.12, 0.95, -1.95], [0.2, 0.1, 0.16], detail);
  for (const [x, z, y] of [
    [1.3, -3.5, 0],
    [-1.5, -3.5, 0],
    [1.32, -2.85, 0],
    [1.3, -3.3, 0.82],
  ] as const)
    barrel(part, [x, FLOOR + y, z], 0.9, detail);
  // The Jolly Roger on the end wall.
  part.box('cloth', [2.0, 1.2, 0.02], { at: [0, 2.75, -3.68], colour: '#17171c' });
  skull(part, [0, 2.55, -3.7], 0.6, detail, '#f1ece0');
  for (const lean of [-1, 1])
    part.box('matte', [1.0, 0.09, 0.03], {
      at: [0, 2.5, -3.66],
      turn: [0, 0, lean * 0.45],
      colour: '#f1ece0',
    });
  torch(part, [1.54, 2.3, 0.4], [-0.14, 0], detail);
  chart(part, [1.44, 1.75, 2.6], -Math.PI / 2, detail);
}

function wayOut(part: Part, detail: Detail): void {
  torch(part, [8.46, 2.3, 2.5], [-0.14, 0], detail);
  torch(part, [2.04, 2.3, 3.4], [0.14, 0], detail);
  // Somebody who never did find the way out.
  const lost = new Part();
  bones(
    lost,
    {
      hands: [
        [-0.42, 0.12, 0.2],
        [0.36, 0.1, 0.42],
      ],
      feet: [
        [-0.2, 0.05, 0.72],
        [0.26, 0.05, 0.78],
      ],
      knees: [
        [-0.17, 0.4, 0.4],
        [0.2, 0.06, 0.45],
      ],
      hips: 0.1,
    },
    detail,
  );
  part.join(lost, { at: [2.3, FLOOR, 1.8], turn: [0, Math.PI / 2, 0] });
  for (const [x, z, size] of [
    [8.0, 3.3, 1],
    [7.9, 1.35, 0.9],
    [7.2, 3.45, 0.75],
  ] as const)
    barrel(part, [x, FLOOR, z], size, detail);
  chest(part, [6.6, FLOOR, 1.45], 0.75, detail);
  hoard(part, [6.6, FLOOR + 0.42, 1.45], [0.42, 0.2, 0.24], detail);
  skull(part, [5.7, FLOOR, 1.3], 0.3, detail);
}

const PIRATES = {
  captain: {
    skin: '#d8a07a',
    coat: '#8e1f2c',
    trim: '#e3b34a',
    legs: '#2a2a38',
    boots: '#1e1714',
    hair: '#241a16',
    hat: 'tricorn',
    hatColour: '#1c1c26',
    beard: true,
  },
  gunner: {
    skin: '#8d5a3c',
    coat: '#2f6f62',
    trim: '#f0e4c4',
    legs: '#5b4a3a',
    boots: '#2a1d14',
    hair: '#1a1210',
    hat: 'scarf',
    hatColour: '#e0a22c',
  },
  gambler: {
    skin: '#e6b490',
    coat: '#e8dcc0',
    trim: '#b03a2c',
    legs: '#30506e',
    boots: '#2a1d14',
    hair: '#a5532a',
    hat: 'scarf',
    hatColour: '#b03a2c',
    beard: true,
  },
  mate: {
    skin: '#c88f66',
    coat: '#2d4a78',
    trim: '#e3b34a',
    legs: '#3a3230',
    boots: '#1e1714',
    hair: '#3a2a20',
    hat: 'tricorn',
    hatColour: '#3a2a20',
  },
} satisfies Record<string, Costume>;

/** The crew asleep in a hammock, slung between two posts along x. */
function hammock(part: Part, detail: Detail): void {
  const cloth = (u: number, v: number, out: number): Point => {
    const along = (u - 0.5) * 2.3;
    const angle = (v - 0.5) * Math.PI * 1.05;
    const wide = 0.32 * Math.cos((u - 0.5) * Math.PI * 0.86) + 0.04;
    return [
      along,
      -0.72 + 0.5 * (along / 1.15) ** 2 + (0.3 - Math.cos(angle) * 0.36) * (wide / 0.36),
      Math.sin(angle) * (wide + out),
    ];
  };
  for (const flip of [false, true])
    part.add(
      'cloth',
      sheet(
        pick(detail, 22, 12, 6),
        pick(detail, 10, 6, 3),
        (u, v) => cloth(u, v, flip ? 0.012 : 0),
        flip,
      ),
      { colour: (x) => (Math.sin(x * 14) > 0 ? '#d9cba4' : '#b7674a') },
    );
  for (const side of [-1, 1])
    for (const z of [-0.05, 0.05])
      bar(part, 'cloth', [side * 1.12, -0.24, z], [side * 1.32, 0, 0], 0.014, '#c9a66b', 2);
  const sleeper = blend(
    0.08,
    egg([0.1, -0.62, 0], [0.42, 0.2, 0.2]),
    egg([0.62, -0.5, 0], [0.15, 0.15, 0.14]),
    ball([0.63, -0.36, 0], 0.03),
    limb([-0.2, -0.62, 0.07], [-0.85, -0.42, 0.09], 0.1, 0.07),
    limb([-0.2, -0.62, -0.07], [-0.85, -0.42, -0.09], 0.1, 0.07),
  );
  part.add(
    'matte',
    sculpt(sleeper, [-1, -0.9, -0.32], [0.85, -0.2, 0.32], pick(detail, 0.045, 0.075, 0.15), (x) =>
      x > 0.68
        ? '#a83232'
        : x > 0.47
          ? '#d8a07a'
          : x > -0.2
            ? '#e8dcc0'
            : x > -0.7
              ? '#30506e'
              : '#2a1d14',
    ),
  );
}

function parrot(part: Part, detail: Detail): void {
  const form = blend(
    0.04,
    egg([0, 0.24, 0], [0.095, 0.16, 0.1]),
    ball([0, 0.43, 0.03], 0.085),
    mirrored(egg([0.095, 0.24, -0.02], [0.03, 0.14, 0.075])),
    limb([0, 0.14, -0.06], [0, -0.16, -0.16], 0.045, 0.02),
  );
  part.add(
    'gloss',
    sculpt(
      form,
      [-0.16, -0.22, -0.22],
      [0.16, 0.55, 0.16],
      pick(detail, 0.025, 0.045, 0.09),
      (x, y) =>
        Math.abs(x) > 0.085 ? (y < 0.2 ? '#2f6fd8' : '#f2b632') : y < 0.02 ? '#2f6fd8' : '#d8342c',
    ),
  );
  part.add('gloss', new ConeGeometry(0.035, 0.1, 8), {
    at: [0, 0.4, 0.125],
    turn: [2.5, 0, 0],
    colour: '#2a2622',
  });
  if (detail === 2) return;
  for (const side of [-1, 1]) {
    part.add('gloss', new SphereGeometry(0.026, 8, 6), {
      at: [side * 0.062, 0.45, 0.075],
      colour: '#fdfaf0',
    });
    part.add('gloss', new SphereGeometry(0.014, 6, 5), {
      at: [side * 0.076, 0.452, 0.09],
      colour: '#14100e',
    });
  }
}

function crocodile(part: Part, isJaw: boolean, detail: Detail): void {
  const green = (_x: number, y: number) => (y > 0.03 ? '#4f7d3a' : '#a9b56a');
  const cell = pick(detail, 0.045, 0.075, 0.15);
  if (isJaw) {
    const snout = blend(0.05, limb([0, 0.04, 0.02], [0, 0.03, 0.62], 0.13, 0.085));
    part.add('gloss', sculpt(snout, [-0.18, -0.01, -0.15], [0.18, 0.22, 0.75], cell, green));
    for (const side of [-1, 1])
      part.add('gloss', new SphereGeometry(0.03, 8, 6), {
        at: [side * 0.045, 0.115, 0.6],
        colour: '#3b5c2b',
      });
  } else {
    const body = blend(
      0.07,
      egg([0, 0, -0.35], [0.24, 0.17, 0.55]),
      limb([0, 0, -0.8], [0.12, -0.02, -1.3], 0.13, 0.03),
      egg([0, 0.05, 0.26], [0.17, 0.12, 0.24]),
      limb([0, -0.02, 0.4], [0, -0.02, 1.0], 0.13, 0.08),
      mirrored(ball([0.1, 0.17, 0.28], 0.055)),
    );
    part.add('gloss', sculpt(body, [-0.36, -0.22, -1.4], [0.36, 0.3, 1.12], cell, green));
    if (detail < 2) {
      for (const side of [-1, 1]) {
        part.add('gloss', new SphereGeometry(0.035, 10, 7), {
          at: [side * 0.12, 0.19, 0.31],
          colour: '#f5d94a',
        });
        part.box('gloss', [0.012, 0.045, 0.012], {
          at: [side * 0.14, 0.19, 0.34],
          colour: '#14100e',
        });
        for (let scale = 0; scale < 7; scale++)
          part.add('gloss', new ConeGeometry(0.035, 0.08, 5), {
            at: [side * 0.06, 0.17 - Math.abs(scale - 3) * 0.02, 0.02 - scale * 0.13],
            colour: '#3b5c2b',
          });
      }
    }
  }
  if (detail < 2)
    for (const side of [-1, 1])
      for (let tooth = 0; tooth < 5; tooth++)
        part.add('gloss', new ConeGeometry(0.018, 0.06, 5), {
          at: isJaw
            ? [side * (0.1 - tooth * 0.007), 0, 0.2 + tooth * 0.1]
            : [side * (0.1 - tooth * 0.007), 0.08, 0.57 + tooth * 0.1],
          turn: [isJaw ? Math.PI : 0, 0, 0],
          colour: '#fdf8e6',
        });
}

function tentacle(part: Part, detail: Detail): void {
  const at = (share: number): Point => [
    Math.sin(share * 4.4) * 0.22 * share,
    share * 1.75,
    0.55 * share ** 2.4 - 0.1 * Math.sin(share * 6),
  ];
  const rows = pick(detail, 22, 12, 6);
  part.add(
    'gloss',
    sheet(pick(detail, 12, 8, 5), rows, (u, v): Point => {
      const share = 1 - v;
      const [x, y, z] = at(share);
      const wide = 0.17 * (1 - share) ** 0.8 + 0.012;
      const angle = u * Math.PI * 2;
      return [x + Math.sin(angle) * wide, y, z + Math.cos(angle) * wide];
    }),
    { colour: (_x, y) => new Color('#8a3f8f').lerp(new Color('#d0679a'), y / 1.8) },
  );
  if (detail === 2) return;
  for (let sucker = 0; sucker < pick(detail, 12, 7, 0); sucker++) {
    const share = 0.08 + sucker * (0.86 / pick(detail, 12, 7, 1));
    const [x, y, z] = at(share);
    const wide = 0.17 * (1 - share) ** 0.8 + 0.012;
    part.add('gloss', new SphereGeometry(wide * 0.36, 8, 6), {
      at: [x + (sucker % 2 ? 1 : -1) * wide * 0.4, y, z + wide * 0.86],
      size: [1, 1, 0.5],
      colour: '#f5c0d4',
    });
  }
}

/** The island seen from outside: rock on every side, with a skull and a mast on top. */
function outside(detail: Detail): Part {
  const part = new Part();
  part.box('matte', [17.8, 0.1, 4.9], { at: [0, 0.03, 6.5], colour: SAND }, 1.2);
  darkness(part, [-8.65, 0.015, -8.65], [8.65, 4.6, FRONT - 0.05]);
  const tint = (_x: number, y: number, _z: number, normal: Vector3) =>
    normal.y > 0.7 && y > 4.2 ? new Color(GRASS) : stone(ROCK, DARK_ROCK)(_x, y, _z);
  const high = 5;
  const bulge = (a: number, y: number, side: number) =>
    0.12 + 0.13 * bump(a * 1.5, y * 1.7, side) - 0.02 * y;
  const face = pierced(
    [-8.8, 0],
    [8.8, high],
    DOORS.map((x) => ({ from: [x - 0.85, 0] as const, to: [x + 0.85, 2.7] as const })),
    pick(detail, 0.5, 0.9, 2),
  );
  const position = face.getAttribute('position');
  for (let index = 0; index < position.count; index++) {
    const [x, y] = [position.getX(index), position.getY(index)];
    const door = Math.min(...DOORS.map((at) => Math.abs(x - at)));
    position.setZ(index, door < 1.2 && y < 3.1 ? 0.1 : 0.25 + 0.25 * bump(x * 1.7, y * 1.7, 0));
  }
  part.add('matte', faceted(face), { at: [0, 0, FRONT], colour: tint });
  const rows = pick(detail, 8, 4, 2);
  part.add(
    'matte',
    rockFace(
      pick(detail, 26, 14, 6),
      rows,
      (u, v) => {
        const [x, y] = [(0.5 - u) * 17.7, (1 - v) * high];
        return [x, y, -8.68 - bulge(x, y, 3) * 0.6];
      },
      true,
    ),
    { colour: tint },
  );
  for (const side of [-1, 1])
    part.add(
      'matte',
      rockFace(
        pick(detail, 20, 11, 5),
        rows,
        (u, v) => {
          const [z, y] = [-8.75 + u * 13.1, (1 - v) * high];
          return [side * (8.68 + bulge(z, y, side) * 0.6), y, z];
        },
        side < 0,
      ),
      { colour: tint },
    );
  const hill = (x: number, z: number): number => {
    const edge = Math.max(
      0,
      Math.min(1, (8.9 - Math.abs(x)) / 2, (z + 8.9) / 1.6, (4.5 - z) / 1.4),
    );
    const peak = 2.1 * Math.exp(-(((x + 1) / 4) ** 2) - ((z + 2.4) / 3.6) ** 2);
    return high - 0.1 + edge * (0.5 + 0.45 * bump(x, 1, z) + peak);
  };
  part.add(
    'matte',
    rockFace(
      pick(detail, 28, 15, 7),
      pick(detail, 22, 12, 5),
      (u, v) => {
        const [x, z] = [(u - 0.5) * 17.7, -8.75 + v * 13.2];
        return [x, hill(x, z), z];
      },
      true,
    ),
    {
      colour: (x, y, z, normal) =>
        new Color(
          normal.y > 0.84
            ? bump(x * 2, 0, z * 2) > 0.1
              ? GRASS
              : '#85a251'
            : y > 6.6
              ? ROCK
              : DARK_ROCK,
        ),
    },
  );
  for (let crag = 0; crag < 30; crag++) {
    const around = (crag / 30) * 4;
    const along = (around % 1) * 2 - 1;
    const [x, z] = (
      around < 1
        ? [along * 8.4, 4.0]
        : around < 2
          ? [8.5, -2.3 + along * 6]
          : around < 3
            ? [along * 8.4, -8.5]
            : [-8.5, -2.3 + along * 6]
    ) as Flat;
    if (Math.abs(x) < 2.5 && z > 3) continue;
    const size = 0.6 + 0.45 * Math.sin(crag * 2.7) ** 2;
    boulder(
      part,
      [x, high - 0.3, z],
      [size * 1.1, size, size * 0.65],
      crag % 3 ? ROCK : DARK_ROCK,
      detail,
      crag,
    );
  }

  // Skull Rock looks out over the way in, with a lamp behind each eye.
  skull(part, [0, 3.95, 3.15], 5.1, detail, '#c9bb9d', '#ff8a2c');

  for (const x of DOORS) {
    // A mouth of a cave held up by ship's timbers, and black inside.
    for (const side of [-1, 1]) {
      part.add('wood', rounded([0.26, 2.9, 0.3], 0.04, detail), {
        at: [x + side * 0.92, 1.45, FRONT + 0.32],
        turn: [0, 0, side * 0.05],
        colour: DARK_OAK,
      });
      if (detail < 2) torch(part, [x + side * 0.92, 2.35, FRONT + 0.48], [0, 0.16], detail);
      boulder(part, [x + side * 1.4, 0, FRONT + 0.4], [0.42, 0.6, 0.36], ROCK, detail);
      // Sacking on both sides of the way through hides the rooms.
      part.add(
        'cloth',
        sheet(
          pick(detail, 12, 6, 2),
          pick(detail, 8, 4, 1),
          (u, v): Point => [
            x + side * (0.86 - u * (0.56 - 0.24 * Math.sin(v * Math.PI * 0.9))),
            2.7 - v * 2.55,
            FRONT + 0.1 + 0.05 * Math.sin(u * 14),
          ],
          side > 0,
        ),
        { colour: '#7a4632' },
      );
    }
    part.add('wood', rounded([2.5, 0.32, 0.36], 0.05, detail), {
      at: [x, 2.95, FRONT + 0.34],
      turn: [0, 0, 0.03],
      colour: OAK,
    });
    skull(part, [x, 3.12, FRONT + 0.36], 0.55, detail, '#efe6cf');
  }

  // The name on ship's planks, hung by ropes from the skull.
  for (const [y, lean] of [
    [3.35, 0.012],
    [2.85, -0.015],
    [2.36, 0.01],
  ] as const)
    part.add('wood', rounded([6.0 - Math.abs(y - 2.85), 0.47, 0.12], 0.03, detail), {
      at: [0, y, FRONT + 0.95],
      turn: [0, 0, lean],
      colour: '#6e472a',
      vary: 0.12,
    });
  part.join(
    lettering(
      'PIRATE',
      { high: 0.62, stroke: 0.17, deep: 0.1, colour: '#ffcf5a', material: 'gloss' },
      detail,
    ),
    { at: [0, 2.93, FRONT + 1.02] },
  );
  part.join(
    lettering(
      'HIDEOUT',
      { high: 0.54, stroke: 0.17, deep: 0.1, colour: '#fff1d0', material: 'gloss' },
      detail,
    ),
    { at: [0, 2.24, FRONT + 1.02] },
  );
  for (const x of [-2.7, 2.7]) {
    rope(
      part,
      [
        [x, 3.4, FRONT + 0.95],
        [x * 0.97, 4.1, FRONT + 0.7],
        [x * 0.94, 4.9, FRONT + 0.1],
      ],
      0.045,
      detail,
    );
    lantern(part, [x * 1.02, 1.8, FRONT + 0.95], 0.32, detail);
    bar(
      part,
      'metal',
      [x * 1.02, 1.95, FRONT + 0.95],
      [x * 1.02, 2.2, FRONT + 0.95],
      0.015,
      '#3a3230',
      2,
    );
  }

  mast(part, hill(-3.6, -3.6), detail);
  beach(part, hill, detail);
  return part;
}

/** The mast of the ship that brought them here, with a torn sail and a crow's nest. */
function mast(part: Part, foot: number, detail: Detail): void {
  const [x, z] = [-3.6, -3.6];
  bar(part, 'wood', [x, foot - 0.3, z], [x + 0.3, 10.7, z], 0.15, OAK, detail);
  bar(part, 'wood', [x - 1.9, 9.1, z + 0.18], [x + 2.4, 9.25, z + 0.18], 0.08, DARK_OAK, detail);
  bar(part, 'wood', [x - 2.2, 7.0, z + 0.18], [x + 2.5, 7.05, z + 0.18], 0.08, DARK_OAK, detail);
  for (const flip of [false, true])
    part.add(
      'cloth',
      sheet(
        pick(detail, 16, 9, 4),
        pick(detail, 10, 6, 3),
        (u, v): Point => {
          const tear = v > 0.85 ? 0.22 * Math.abs(Math.sin(u * 17)) : 0;
          return [
            x + 0.2 + (u - 0.5) * (3.9 + v * 0.5),
            9.1 - v * 2.1 + tear,
            z + 0.25 + 0.5 * Math.sin(v * Math.PI) + (flip ? -0.01 : 0.01),
          ];
        },
        !flip,
      ),
      { colour: (px, py) => (Math.sin(px * 5) > 0 ? '#e9dcc0' : py > 8.6 ? '#b5443a' : '#c25348') },
    );
  part.add('wood', new CylinderGeometry(0.5, 0.36, 0.55, pick(detail, 14, 10, 6), 1, true), {
    at: [x + 0.25, 9.85, z],
    colour: OAK,
    vary: 0.1,
  });
  part.add('wood', new CylinderGeometry(0.37, 0.37, 0.06, 12), {
    at: [x + 0.25, 9.6, z],
    colour: DARK_OAK,
  });
  if (detail === 2) return;
  for (const side of [-1, 1]) {
    const end: Point = [x + side * 2.1, foot - 0.3, z - 1.1];
    for (const spread of [-0.25, 0.25])
      bar(part, 'cloth', [x + 0.25, 9.5, z], [end[0] + spread, end[1], end[2]], 0.02, '#c9a66b', 2);
    for (let rung = 1; rung < 9; rung++) {
      const share = rung / 9;
      const at = (spread: number): Point => [
        x + 0.25 + (end[0] + spread - x - 0.25) * share,
        9.5 + (end[1] - 9.5) * share,
        z + (end[2] - z) * share,
      ];
      bar(part, 'cloth', at(-0.25), at(0.25), 0.016, '#c9a66b', 2);
    }
  }
}

function beach(part: Part, hill: (x: number, z: number) => number, detail: Detail): void {
  cannon(part, [-1.7, 0.08, 5.6], 0.25, 1.1, detail);
  chest(part, [1.5, 0.08, 5.6], 1, detail, -0.2);
  hoard(part, [1.5, 0.55, 5.6], [0.6, 0.38, 0.36], detail);
  hoard(part, [2.3, 0.08, 6.0], [0.6, 0.3, 0.45], detail);
  barrel(part, [0.1, 0.08, 5.4], 1, detail);
  barrel(part, [-0.6, 0.08, 5.1], 0.85, detail);
  // A small boat pulled up on the sand.
  const boat = new Part();
  for (const flip of [false, true])
    boat.add(
      'wood',
      sheet(
        pick(detail, 14, 8, 5),
        pick(detail, 18, 10, 5),
        (u, v): Point => {
          const along = v * 2 - 1;
          const wide = 0.62 * (1 - Math.abs(along) ** 2.4) + 0.02;
          const angle = (u - 0.5) * Math.PI;
          const inner = flip ? 0.93 : 1;
          return [
            Math.sin(angle) * wide * inner,
            0.62 - Math.cos(angle) * 0.55 * inner + 0.22 * along ** 4,
            along * 1.45,
          ];
        },
        !flip,
      ),
      { colour: (_x, y) => (y > 0.5 ? '#b5443a' : '#8a6a48') },
    );
  for (const z of [-0.6, 0.35])
    boat.box('wood', [1.05, 0.06, 0.26], { at: [0, 0.42, z], colour: OAK });
  bar(boat, 'wood', [-0.75, 0.75, -0.7], [0.5, 0.55, 1.0], 0.03, '#c79a62', detail);
  part.join(boat, { at: [7.1, 0.02, 6.7], turn: [0, 0.25, 0.12] });

  for (const [x, y, z, high, lean] of [
    [-8.1, 0, 7.6, 4.4, 0.6],
    [8.2, 0, 5.3, 4.2, 0.4],
    [-7.3, 0, 5.4, 3.4, 0.5],
    [5.6, hill(5.6, 0.4), 0.4, 3.8, 0.7],
    [-6.6, hill(-6.6, 0.6), 0.6, 3.6, 0.6],
    [4.4, hill(4.4, -5.4), -5.4, 4.0, 0.7],
    [7.0, hill(7, -6.8), -6.8, 3.2, 0.5],
  ] as const)
    palm(part, [x, y - 0.1, z], high, lean, detail);
  for (const [x, z, size] of [
    [-6.6, 7.6, 0.6],
    [-6.5, 4.9, 0.7],
    [6.5, 4.9, 0.6],
    [-2.9, 4.9, 0.55],
    [2.9, 4.9, 0.5],
  ] as const)
    fern(part, [x, 0.08, z], size, '#5d9a45', detail);
  for (const [x, z] of [
    [3, 0],
    [-1, -7],
    [7, -2],
    [-7, -5],
    [1.5, -5],
  ] as const)
    fern(part, [x, hill(x, z) - 0.05, z], 0.8, '#6fae4c', detail);

  const wood = { colour: '#94683f' };
  logFence(
    part,
    [
      ...frontRuns(8.8, 8.8, WAYS),
      [
        [8.8, 8.8],
        [8.8, 4.5],
      ],
      [
        [-8.8, 8.8],
        [-8.8, 4.5],
      ],
      [
        [-3, 8.8],
        [-3, 5.2],
      ],
      [
        [3, 8.8],
        [3, 5.2],
      ],
    ],
    wood,
    detail,
  );
  archway(part, [WAYS[0], 0, 8.8], true, detail);
  archway(part, [WAYS[1], 0, 8.8], false, detail);
}

function build(detail: Detail): Parts {
  const make = (paint: (part: Part) => void): Part => {
    const part = new Part();
    paint(part);
    return part;
  };
  const pirate = (look: Costume, hands: [Point, Point], at: Point, more?: (part: Part) => void) =>
    lit(
      make((part) => {
        character(part, look, hands, detail);
        more?.(part);
      }),
      at,
    );
  return {
    static: outside(detail),
    inside: inside(detail),
    flag: make((part) => {
      for (const flip of [false, true])
        part.add(
          'cloth',
          sheet(
            pick(detail, 12, 7, 3),
            4,
            (u, v): Point => [
              u * 1.5,
              0.9 - v * 0.9,
              0.1 * Math.sin(u * 7) * u + (flip ? -0.006 : 0.006),
            ],
            !flip,
          ),
          { colour: '#17171c' },
        );
      if (detail === 2) return;
      for (const side of [0, Math.PI]) {
        const badge = new Part();
        skull(badge, [0, 0.38, -0.02], 0.36, 1, '#f1ece0');
        for (const lean of [-1, 1])
          badge.box('matte', [0.6, 0.05, 0.03], {
            at: [0, 0.3, 0.06],
            turn: [0, 0, lean * 0.5],
            colour: '#f1ece0',
          });
        part.join(badge, { at: [0.7, 0, 0], turn: [0, side, 0], size: [1, 1, 0.5] });
      }
    }),
    'inside-lantern': make((part) => {
      bar(part, 'metal', [0, 0, 0], [0, -0.75, 0], 0.012, '#3a3230', 2);
      lantern(part, [0, -1.0, 0], 0.42, detail);
    }),
    'inside-board': lit(
      make((part) => {
        part.add('wood', rounded([0.5, 0.07, 1.36], 0.02, detail), {
          at: [0, -0.035, 0],
          colour: '#94683f',
        });
        for (const z of [-0.6, 0.6])
          part.add('cloth', new TorusGeometry(0.06, 0.02, 5, 10), {
            at: [0, -0.03, z],
            turn: [0, Math.PI / 2, 0],
            colour: '#c9a66b',
          });
      }),
      [-3, 0.6, -6.4],
    ),
    'inside-parrot': lit(
      make((part) => parrot(part, detail)),
      [-2.75, 1.62, 2.9],
    ),
    'inside-hammock': lit(
      make((part) => hammock(part, detail)),
      [-4, 1.95, -1.2],
    ),
    'inside-rat': lit(
      make((part) => {
        const form = blend(
          0.03,
          egg([0, 0.07, -0.05], [0.06, 0.06, 0.11]),
          egg([0, 0.08, 0.09], [0.035, 0.035, 0.06]),
          mirrored(ball([0.035, 0.12, 0.06], 0.022)),
        );
        part.add(
          'matte',
          sculpt(
            form,
            [-0.1, 0, -0.2],
            [0.1, 0.18, 0.2],
            pick(detail, 0.022, 0.04, 0.07),
            () => '#6d5f58',
          ),
        );
        part.add(
          'matte',
          tube(
            [
              [0, 0.05, -0.14],
              [0.05, 0.03, -0.28],
              [-0.02, 0.03, -0.42],
            ],
            0.01,
            detail,
          ),
          { colour: '#d49a92' },
        );
      }),
      [-8.2, 0.1, -1.6],
    ),
    'inside-crocodile': lit(
      make((part) => crocodile(part, false, detail)),
      [-3, 0.16, -4.85],
    ),
    'inside-crocodile-jaw': lit(
      make((part) => crocodile(part, true, detail)),
      [-3, 0.3, -5],
    ),
    'inside-tentacle': lit(
      make((part) => tentacle(part, detail)),
      [-2.9, 0.1, -8],
    ),
    'inside-chest-lid': lit(
      make((part) => lid(part, detail)),
      [4, 0.98, -8.42],
    ),
    'inside-captain': pirate(
      PIRATES.captain,
      [
        [-0.42, 1.62, 0.3],
        [0.34, 1.05, 0.3],
      ],
      [8, 0.62, -5.4],
      (part) => {
        // His sword is raised, and well above the heads of anybody who walks past.
        bar(part, 'metal', [-0.42, 1.6, 0.32], [-0.62, 2.35, 0.36], 0.018, '#dfe4ea', detail);
        part.add('gold', new TorusGeometry(0.07, 0.014, 6, 14), {
          at: [-0.42, 1.62, 0.33],
          turn: [Math.PI / 2, 0, 0],
          colour: PAINT.gold,
        });
        if (detail < 2)
          part.box('matte', [0.07, 0.05, 0.02], { at: [0.05, 1.625, 0.135], colour: '#14100e' });
      },
    ),
    'inside-gunner': pirate(
      PIRATES.gunner,
      [
        [-0.3, 1.0, 0.22],
        [0.36, 1.3, 0.36],
      ],
      [3, 0.1, -2.6],
      (part) => {
        bar(part, 'wood', [0.36, 1.28, 0.38], [0.46, 1.75, 0.5], 0.02, '#94683f', detail);
        part.add('bulb', flame(), { at: [0.46, 1.72, 0.5], size: 0.45, colour: '#ff9a3c' });
      },
    ),
    'inside-gambler': pirate(
      PIRATES.gambler,
      [
        [-0.2, 1.12, 0.36],
        [0.2, 1.08, 0.4],
      ],
      [-1.25, 0.02, -1.6],
      (part) => {
        for (let card = 0; card < 4; card++)
          part.box('matte', [0.09, 0.14, 0.004], {
            at: [-0.16 + card * 0.03, 1.2, 0.4 + card * 0.006],
            turn: [0, 0, 0.35 - card * 0.22],
            colour: '#fbf6e8',
          });
      },
    ),
    'inside-mate': pirate(
      PIRATES.mate,
      [
        [-0.34, 1.02, 0.2],
        [0.26, 1.42, 0.34],
      ],
      [-0.1, 0.02, -2.8],
      (part) => {
        part.add('metal', new CylinderGeometry(0.055, 0.065, 0.16, 12), {
          at: [0.26, 1.48, 0.4],
          colour: '#b9bec4',
        });
      },
    ),
    'inside-wheel': lit(
      make((part) => {
        part.add('wood', new TorusGeometry(0.46, 0.05, 8, pick(detail, 32, 18, 10)), {
          colour: OAK,
        });
        part.add('gold', new TorusGeometry(0.46, 0.02, 6, pick(detail, 32, 18, 10)), {
          at: [0, 0, 0.045],
          colour: PAINT.gold,
        });
        part.add('wood', new SphereGeometry(0.11, 12, 9), { colour: DARK_OAK });
        for (let spoke = 0; spoke < 8; spoke++) {
          const angle = (spoke / 8) * Math.PI * 2;
          bar(
            part,
            'wood',
            [0, 0, 0],
            [Math.sin(angle) * 0.64, Math.cos(angle) * 0.64, 0],
            0.026,
            '#94683f',
            detail,
          );
        }
      }),
      [8.1, 1.45, -1.3],
    ),
    'inside-ship': lit(
      make((part) => {
        // A flat ship for the painted sea, half a metre long.
        part.add(
          'gloss',
          cutout(
            polygon([
              [-0.36, 0.1],
              [-0.27, -0.12],
              [0.25, -0.12],
              [0.42, 0.13],
              [0.2, 0.05],
              [-0.22, 0.05],
            ]),
            0.03,
            detail,
          ),
          { colour: '#6b4226' },
        );
        for (const [x, high] of [
          [-0.13, 0.42],
          [0.12, 0.5],
        ] as const) {
          part.box('gloss', [0.018, high + 0.05, 0.02], {
            at: [x, high / 2 + 0.05, 0.015],
            colour: DARK_OAK,
          });
          part.box('gloss', [0.22, high * 0.62, 0.02], {
            at: [x + 0.02, high * 0.58 + 0.03, 0.03],
            colour: '#f6ecd4',
          });
        }
      }),
      [4.6, 1.95, -3.05],
    ),
  };
}

export default { build, shading: 0.55 } satisfies ModelSource;
