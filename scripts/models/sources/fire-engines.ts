import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import definition from '../../../src/simulation/content/rides/fire-engines.json' with { type: 'json' };
import { courseOf } from '../../../src/simulation/rides/course.ts';
import {
  PAINT,
  archway,
  bar,
  bulb,
  lathe,
  planks,
  rounded,
  sheet,
  tube,
} from '../kit/fairground.ts';
import {
  along,
  beacon,
  farFence,
  flame,
  headlamp,
  kerbs,
  road,
  steering,
  stripe,
  tyre,
} from '../kit/explore-drive.ts';
import type { Flat, Point } from '../kit/explore-drive.ts';
import { bush, tufts } from '../kit/grounds.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { roof, windowOn } from '../kit/rooms.ts';
import { lettering } from '../kit/round.ts';
import { blend, carve, egg, sculpt, slab } from '../kit/sculpt.ts';
import { frontRuns } from '../kit/station.ts';

const { motion } = definition;
const { ground, floor: FLOOR } = motion;
const course = courseOf(ground);
const HALF = ground.width / 2;
const SIZE: Flat = [11.7, 11.7];
const WAYS = [-4.5, 4.5] as const;
const RED = '#d5332a';
const CREAM = '#fbf1da';
const BRICK = '#b4503c';
const SLATE = '#4d5a6b';
const isOpen = (from: number, to: number) =>
  from > course.length - 18.5 && to < course.length + 0.1;

/** Rows of bricks that stand a little proud of a wall that faces +Z. */
function brickwork(
  part: Part,
  [x, y, z]: Point,
  [wide, high]: Flat,
  colour: string,
  turn: number,
  detail: Detail,
) {
  if (detail > 0) return;
  const wall = new Part();
  const count = Math.round(wide * high * 1.3);
  for (let index = 0; index < count; index++) {
    const row = (index * 7) % Math.floor(high / 0.16);
    const across = ((index * 0.618) % 1) * (wide - 0.4) - wide / 2 + 0.2;
    wall.box(
      'matte',
      [0.3, 0.1, 0.03],
      { at: [Math.round(across / 0.17) * 0.17, 0.12 + row * 0.16, 0], colour, vary: 0.22 },
      9,
    );
  }
  part.join(wall, { at: [x, y, z], turn: [0, turn, 0] });
}

/** A town house of brick. Its front faces +Z and it stands on y = 0. */
function house(
  size: Point,
  {
    wall,
    top,
    door,
    storeys = 2,
    peak = 1.7,
  }: { wall: string; top: string; door: string; storeys?: number; peak?: number },
  detail: Detail,
  windows: 'bulb' | 'glow' = 'bulb',
): Part {
  const part = new Part();
  const [wide, high, deep] = size;
  part.box('matte', [wide, high, deep], { at: [0, high / 2, 0], colour: wall, vary: 0.03 }, 1.4);
  part.box('matte', [wide + 0.14, 0.3, deep + 0.14], { at: [0, 0.15, 0], colour: '#9c968c' }, 9);
  brickwork(part, [0, 0.3, deep / 2 + 0.005], [wide, high - 0.3], wall, 0, detail);
  for (const side of [-1, 1])
    brickwork(
      part,
      [side * (wide / 2 + 0.005), 0.3, 0],
      [deep, high - 0.3],
      wall,
      (side * Math.PI) / 2,
      detail,
    );
  part.add('gloss', rounded([wide + 0.36, 0.16, deep + 0.36], 0.05, detail), {
    at: [0, high, 0],
    colour: CREAM,
  });
  if (detail < 2 && storeys > 1)
    part.box(
      'gloss',
      [wide + 0.1, 0.12, deep + 0.1],
      { at: [0, high / storeys, 0], colour: CREAM },
      9,
    );
  roof(
    part,
    {
      from: [-wide / 2 - 0.35, -deep / 2 - 0.35],
      to: [wide / 2 + 0.35, deep / 2 + 0.35],
      eave: high + 0.05,
      ridge: high + peak,
      along: 'x',
      hip: deep * 0.42,
      rows: pick(detail, 8, 5, 2),
      tile: pick(detail, 0.42, 0.7, 2),
      colour: top,
    },
    detail,
  );
  part.box('matte', [0.5, 1.1, 0.5], { at: [wide * 0.28, high + peak * 0.9, 0], colour: wall }, 9);
  if (detail < 2)
    for (const x of [-0.12, 0.12])
      part.add('matte', new CylinderGeometry(0.08, 0.1, 0.3, 8), {
        at: [wide * 0.28 + x, high + peak * 0.9 + 0.68, 0],
        colour: '#c9683f',
      });
  const glow = {
    frame: CREAM,
    glass: windows === 'glow' ? '#ff9a3c' : PAINT.bulb,
    material: windows,
  };
  const floor = high / storeys;
  const rooms = (long: number) => Math.max(1, Math.round(long / 2.2));
  for (let storey = 0; storey < storeys; storey++) {
    const y = storey * floor + floor * 0.34;
    const add = (
      count: number,
      long: number,
      place: (across: number) => Point,
      turn: number,
      skip = -1,
    ) => {
      for (let index = 0; index < count; index++) {
        if (index === skip) continue;
        windowOn(
          part,
          place(((index + 0.5) / count - 0.5) * long),
          [0.9, floor * 0.46],
          glow,
          detail,
          turn,
        );
      }
    };
    const across = rooms(wide);
    add(across, wide, (at) => [at, y, deep / 2], 0, storey === 0 ? Math.floor(across / 2) : -1);
    for (const side of [-1, 1])
      add(rooms(deep), deep, (at) => [(side * wide) / 2, y, at], (side * Math.PI) / 2);
    if (detail < 2) add(across, wide, (at) => [at, y, -deep / 2], Math.PI);
  }
  const at = ((Math.floor(rooms(wide) / 2) + 0.5) / rooms(wide) - 0.5) * wide;
  part.add('gloss', rounded([1.16, 2.0, 0.12], 0.04, detail), {
    at: [at, 1.0, deep / 2],
    colour: CREAM,
  });
  part.add('gloss', rounded([0.94, 1.86, 0.12], 0.04, detail), {
    at: [at, 0.94, deep / 2 + 0.05],
    colour: door,
  });
  if (detail < 2) {
    part.add('gold', new SphereGeometry(0.05, 8, 6), {
      at: [at + 0.34, 0.95, deep / 2 + 0.14],
      colour: PAINT.gold,
    });
    for (const x of [-0.2, 0.2])
      for (const y of [0.55, 1.35])
        part.add('gloss', rounded([0.3, 0.58, 0.05], 0.02, detail), {
          at: [at + x, y, deep / 2 + 0.11],
          colour: door,
        });
    part.box('matte', [1.4, 0.16, 0.5], { at: [at, 0.08, deep / 2 + 0.3], colour: '#b9b2a6' });
  }
  return part;
}

/** The fire station: two bays with red doors, a clock and a tower to dry the hoses in. */
function fireStation(detail: Detail): Part {
  const part = new Part();
  const [wide, high, deep] = [6.4, 3.7, 4.6];
  part.box('matte', [wide, high, deep], { at: [0, high / 2, 0], colour: BRICK, vary: 0.03 }, 1.4);
  brickwork(part, [0, 0.1, deep / 2 + 0.005], [wide, high - 0.1], BRICK, 0, detail);
  for (const side of [-1, 1])
    brickwork(
      part,
      [side * (wide / 2 + 0.005), 0.1, 0],
      [deep, high - 0.1],
      BRICK,
      (side * Math.PI) / 2,
      detail,
    );
  part.add('gloss', rounded([wide + 0.3, 0.3, deep + 0.3], 0.07, detail), {
    at: [0, high, 0],
    colour: CREAM,
  });
  part.box('matte', [wide - 0.3, 0.1, deep - 0.3], { at: [0, high + 0.18, 0], colour: SLATE });
  // Bay doors, folded from red panels with a row of windows.
  for (const x of [-1.85, 0.75]) {
    part.add('gloss', rounded([2.36, 2.66, 0.14], 0.05, detail), {
      at: [x, 1.33, deep / 2],
      colour: CREAM,
    });
    for (let leaf = 0; leaf < 4; leaf++) {
      const at = x - 0.78 + leaf * 0.52;
      part.add('gloss', rounded([0.48, 2.44, 0.1], 0.03, detail), {
        at: [at, 1.22, deep / 2 + 0.06],
        colour: RED,
      });
      part.box('bulb', [0.3, 0.5, 0.04], { at: [at, 1.9, deep / 2 + 0.11], colour: PAINT.bulb });
      if (detail < 2)
        for (const y of [0.45, 1.1])
          part.add('gloss', rounded([0.32, 0.5, 0.04], 0.02, detail), {
            at: [at, y, deep / 2 + 0.12],
            colour: '#b9281f',
          });
    }
    part.join(beacon('#ff3a2a', detail, 0.1), { at: [x, 2.68, deep / 2 + 0.02] });
  }
  part.add('gloss', rounded([5.2, 0.6, 0.12], 0.05, detail), {
    at: [-0.5, 3.18, deep / 2 + 0.06],
    colour: '#24406e',
  });
  lettering(
    part,
    'FIRE STATION',
    { at: [-0.5, 3.18, deep / 2 + 0.14], height: 0.38, colour: PAINT.gold, material: 'gold' },
    detail,
  );
  for (const side of [-1, 1])
    for (const z of [-1.2, 1.0])
      windowOn(
        part,
        [(side * wide) / 2, 1.2, z],
        [0.9, 1.4],
        { frame: CREAM },
        detail,
        (side * Math.PI) / 2,
      );
  for (const x of [-2, 0, 2])
    windowOn(part, [x, 1.2, -deep / 2], [0.9, 1.4], { frame: CREAM }, detail, Math.PI);
  // The tower.
  const [tx, tz, tall] = [2.45, -0.9, 7.6];
  part.box('matte', [1.7, tall, 1.7], { at: [tx, tall / 2, tz], colour: BRICK, vary: 0.03 }, 1.6);
  for (const side of [0, 1, 2, 3]) {
    const turn = (side * Math.PI) / 2;
    const face = (y: number, out: number): Point => [
      tx + Math.sin(turn) * out,
      y,
      tz + Math.cos(turn) * out,
    ];
    brickwork(part, face(3.8, 0.855), [1.7, 3.6], BRICK, turn, detail);
    const clock = new Part();
    clock.add('gloss', new CylinderGeometry(0.6, 0.6, 0.12, pick(detail, 28, 16, 8)), {
      turn: [Math.PI / 2, 0, 0],
      colour: '#24406e',
    });
    clock.add('bulb', new CylinderGeometry(0.5, 0.5, 0.06, pick(detail, 28, 16, 8)), {
      at: [0, 0, 0.05],
      turn: [Math.PI / 2, 0, 0],
      colour: '#fff3cf',
    });
    if (detail < 2) {
      for (let hour = 0; hour < 12; hour++)
        clock.box('gloss', [0.03, 0.1, 0.03], {
          at: [Math.sin((hour * Math.PI) / 6) * 0.42, Math.cos((hour * Math.PI) / 6) * 0.42, 0.08],
          turn: [0, 0, (-hour * Math.PI) / 6],
          colour: '#22252b',
        });
      clock.box('gloss', [0.04, 0.38, 0.03], {
        at: [0.08, 0.15, 0.1],
        turn: [0, 0, -0.5],
        colour: '#22252b',
      });
      clock.box('gloss', [0.05, 0.27, 0.03], {
        at: [-0.1, 0.06, 0.11],
        turn: [0, 0, 1.05],
        colour: '#22252b',
      });
    }
    part.join(clock, { at: face(6.6, 0.87), turn: [0, turn, 0] });
  }
  part.add('gloss', rounded([2.0, 0.2, 2.0], 0.06, detail), { at: [tx, tall, tz], colour: CREAM });
  // An open belfry with a gold bell under a red roof.
  for (const x of [-0.7, 0.7])
    for (const z of [-0.7, 0.7])
      bar(
        part,
        'gloss',
        [tx + x, tall, tz + z],
        [tx + x, tall + 1.2, tz + z],
        0.08,
        CREAM,
        detail === 0 ? 1 : 2,
      );
  part.add(
    'gold',
    lathe(
      [
        [0, 0.55],
        [0.12, 0.52],
        [0.2, 0.36],
        [0.24, 0.14],
        [0.36, 0],
        [0.3, 0],
      ].reverse() as Flat[],
      pick(detail, 20, 12, 7),
    ),
    { at: [tx, tall + 0.4, tz], colour: PAINT.gold },
  );
  bar(part, 'wood', [tx - 0.7, tall + 1.05, tz], [tx + 0.7, tall + 1.05, tz], 0.05, '#6b4a35', 2);
  roof(
    part,
    {
      from: [tx - 1.1, tz - 1.1],
      to: [tx + 1.1, tz + 1.1],
      eave: tall + 1.15,
      ridge: tall + 2.4,
      along: 'x',
      hip: 1.08,
      rows: pick(detail, 6, 4, 1),
      tile: pick(detail, 0.34, 0.6, 2.4),
      colour: RED,
    },
    detail,
  );
  bulb(part, [tx, tall + 2.5, tz], 0.13, detail);
  return part;
}

/** A dalmatian that sits up and watches. It faces +Z. */
function dog(detail: Detail): Part {
  const part = new Part();
  const shape = blend(
    0.09,
    egg([0, 0.42, -0.1], [0.2, 0.36, 0.22]),
    egg([0, 0.9, 0.06], [0.17, 0.16, 0.18]),
    egg([0, 0.85, 0.23], [0.09, 0.08, 0.13]),
    slab([0.1, 0.22, 0.12], [0.03, 0.2, 0.03], 0.04),
    slab([-0.1, 0.22, 0.12], [0.03, 0.2, 0.03], 0.04),
    egg([0, 0.12, -0.02], [0.27, 0.12, 0.26]),
  );
  part.add(
    'matte',
    sculpt(
      shape,
      [-0.4, -0.05, -0.45],
      [0.4, 1.2, 0.5],
      pick(detail, 0.045, 0.075, 0.16),
      (x, y, z) =>
        Math.sin(x * 23 + 1) * Math.sin(y * 19) * Math.sin(z * 21 + 2) > 0.3
          ? '#2a2628'
          : '#f7f4ee',
    ),
  );
  if (detail === 2) return part;
  for (const side of [-1, 1]) {
    part.add('matte', new SphereGeometry(0.09, 10, 7), {
      at: [side * 0.17, 0.92, 0.03],
      size: [0.45, 1.3, 0.8],
      turn: [0, 0, side * 0.3],
      colour: '#2a2628',
    });
    part.add('gloss', new SphereGeometry(0.026, 8, 6), {
      at: [side * 0.07, 0.96, 0.215],
      colour: '#141214',
    });
  }
  part.add('gloss', new SphereGeometry(0.04, 8, 6), { at: [0, 0.88, 0.36], colour: '#141214' });
  part.add('gloss', new TorusGeometry(0.15, 0.028, 6, 16), {
    at: [0, 0.73, 0],
    turn: [1.35, 0, 0],
    colour: RED,
  });
  part.add('gloss', new SphereGeometry(0.2, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), {
    at: [0, 1.02, 0.02],
    size: [0.85, 0.85, 0.95],
    colour: RED,
  });
  part.add('gloss', new CylinderGeometry(0.24, 0.25, 0.025, 16), {
    at: [0, 1.03, 0.02],
    size: [0.85, 1, 1.05],
    colour: RED,
  });
  return part;
}

/** The big engine that has come to put the fire out. It faces -X, and its ladder is another part. */
function bigEngine(detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.12, 0.17, 0.4);
  part.add('gloss', rounded([4.6, 0.9, 1.6], 0.1, detail), { at: [0.1, 0.85, 0], colour: RED });
  const cab = carve(
    0.05,
    slab([-1.7, 1.25, 0], [0.72, 0.72, 0.7], 0.14),
    slab([-2.55, 1.6, 0], [0.2, 0.24, 0.6], 0.05),
  );
  part.add(
    'gloss',
    sculpt(cab, [-2.8, 0.2, -1], [-0.7, 2.3, 1], cell, (_, y) => (y > 1.95 ? CREAM : RED)),
  );
  part.box('glass', [0.05, 0.52, 1.24], { at: [-2.37, 1.6, 0], colour: '#bfe0ea' });
  for (const z of [-1, 1]) {
    part.box('glass', [0.8, 0.46, 0.04], { at: [-1.7, 1.62, z * 0.845], colour: '#bfe0ea' });
    part.box('gloss', [4.4, 0.14, 0.03], { at: [0.1, 0.92, z * 0.81], colour: PAINT.yellow });
    for (const x of [-1.55, 1.5])
      part.join(tyre({ radius: 0.42, wide: 0.3, hub: PAINT.steel }, detail), {
        at: [x, 0.42, z * 0.76],
        turn: [0, Math.PI / 2, 0],
      });
    if (detail < 2)
      for (const x of [-0.55, 0.15, 0.85])
        part.add('metal', rounded([0.6, 0.5, 0.04], 0.03, detail), {
          at: [x, 1.02, z * 0.81],
          colour: PAINT.steel,
        });
    part.add('metal', new CylinderGeometry(0.1, 0.1, 0.12, 10), {
      at: [-2.27, 0.82, z * 0.55],
      turn: [0, 0, Math.PI / 2],
      colour: PAINT.steel,
    });
    bulb(part, [-2.34, 0.82, z * 0.55], 0.09, detail);
    part.add('glow', rounded([0.3, 0.14, 0.4], 0.05, detail), {
      at: [-1.7, 2.08, z * 0.4],
      colour: '#3f7dff',
    });
  }
  part.add('metal', rounded([0.16, 0.2, 1.7], 0.05, detail), {
    at: [-2.42, 0.48, 0],
    colour: PAINT.steel,
  });
  // The turntable that the ladder stands on.
  part.add('metal', new CylinderGeometry(0.62, 0.7, 0.24, pick(detail, 24, 14, 8)), {
    at: [1.4, 1.38, 0],
    colour: PAINT.iron,
  });
  return part;
}

/** The ladder, held up towards -Z, with a hose that sends an arc of water from its top. */
function ladder(detail: Detail): Part {
  const part = new Part();
  part.add('gloss', rounded([0.8, 0.5, 0.9], 0.08, detail), { at: [0, 0.22, 0.05], colour: RED });
  const pitch = 0.72;
  const at = (metres: number, up = 0): Point => [
    0,
    0.4 + Math.sin(pitch) * metres + Math.cos(pitch) * up,
    -Math.cos(pitch) * metres + Math.sin(pitch) * up,
  ];
  const stages: readonly (readonly [number, number, number, number])[] = [
    [-0.5, 3.1, 0.34, 0],
    [2.2, 5.2, 0.27, 0.08],
  ];
  for (const [from, to, half, lift] of stages) {
    for (const x of [-half, half]) {
      const point = (metres: number, up: number): Point => {
        const [, y, z] = at(metres, up);
        return [x, y, z];
      };
      bar(part, 'metal', point(from, lift), point(to, lift), 0.04, '#dfe3e8', 2);
      bar(part, 'metal', point(from, lift + 0.32), point(to, lift + 0.32), 0.026, '#dfe3e8', 2);
      if (detail === 2) continue;
      const braces = Math.round((to - from) / pick(detail, 0.45, 0.9, 2));
      for (let brace = 0; brace < braces; brace++) {
        const step = (to - from) / braces;
        bar(
          part,
          'metal',
          point(from + brace * step, lift + (brace % 2) * 0.32),
          point(from + (brace + 1) * step, lift + ((brace + 1) % 2) * 0.32),
          0.016,
          '#dfe3e8',
          2,
        );
      }
    }
    for (let rung = 0; rung < (to - from) / pick(detail, 0.3, 0.45, 1); rung++) {
      const [, y, z] = at(from + rung * pick(detail, 0.3, 0.45, 1) + 0.1, lift);
      bar(part, 'metal', [-half, y, z], [half, y, z], 0.022, '#c9ced6', 2);
    }
  }
  bar(part, 'metal', [0, 0.1, -0.35], at(1.5), 0.07, PAINT.steel, 1);
  // The basket at the top, and the nozzle.
  const [, by, bz] = at(5.35);
  part.add('gloss', rounded([0.9, 0.1, 0.7], 0.04, detail), { at: [0, by, bz - 0.1], colour: RED });
  for (const x of [-0.42, 0.42])
    for (const z of [-0.4, 0.2])
      bar(part, 'metal', [x, by, bz + z], [x, by + 0.8, bz + z], 0.022, '#dfe3e8', 2);
  part.add(
    'metal',
    tube(
      [
        [-0.42, by + 0.8, bz + 0.2],
        [-0.42, by + 0.8, bz - 0.4],
        [0.42, by + 0.8, bz - 0.4],
        [0.42, by + 0.8, bz + 0.2],
      ],
      0.024,
      detail,
    ),
    { colour: '#dfe3e8' },
  );
  bar(part, 'gold', [0, by + 0.72, bz - 0.2], [0, by + 0.78, bz - 0.75], 0.055, PAINT.gold, 1);
  // Water falls in an arc on to the windows.
  const arc = Array.from({ length: 9 }, (_, index): Point => {
    const share = index / 8;
    return [0, by + 0.78 + 0.35 * share - 2.0 * share * share, bz - 0.7 - share * 2.7];
  });
  for (const [x, thick] of [
    [0, 0.055],
    [0.05, 0.03],
    [-0.05, 0.03],
  ] as Flat[])
    part.add(
      'water',
      tube(
        arc.map(([, y, z], index): Point => [
          x * (1 + index * 0.7),
          y - Math.abs(x) * index * 0.3,
          z,
        ]),
        thick,
        detail,
      ),
      { colour: '#bfe6fb' },
    );
  if (detail < 2)
    for (let drop = 0; drop < 16; drop++)
      part.add('water', new SphereGeometry(0.05 + (drop % 3) * 0.02, 6, 5), {
        at: [
          Math.sin(drop * 2.4) * 0.3,
          by - 0.75 + Math.cos(drop * 1.7) * 0.25,
          bz - 3.2 + Math.sin(drop * 1.1) * 0.2,
        ],
        colour: '#dff3fd',
      });
  return part;
}

function town(detail: Detail): Part {
  const part = new Part();
  part.box(
    'matte',
    [SIZE[0] * 2, 0.06, SIZE[1] * 2],
    { at: [0, 0.03, 0], colour: '#7fb35c', vary: 0.03 },
    pick(detail, 1.2, 2.4, 6),
  );
  road(
    part,
    course,
    { half: HALF, y: FLOOR, colour: '#565b66', shoulder: '#c8c2b6', out: 0.7 },
    detail,
  );
  if (detail < 2) stripe(part, course, [-0.05, 0.05], FLOOR + 0.012, '#f4f0e4', detail);
  for (const side of [-1, 1] as const)
    kerbs(
      part,
      course,
      {
        outline: [
          [HALF - 0.02, 0],
          [HALF, 0.12],
          [HALF + 0.04, 0.15],
          [HALF + 0.24, 0.15],
          [HALF + 0.28, 0],
        ],
        side,
        long: 0.8,
        colours: ['#e9e4d8', '#d8d2c5'],
        material: 'matte',
        ...(side > 0 && { isOpen }),
      },
      detail,
    );
  // Zebra crossing.
  for (let bar = 0; bar < 5; bar++)
    part.box('matte', [0.34, 0.012, 1.4], {
      at: [-10.1 + bar * 0.6, FLOOR + 0.02, -1.4],
      colour: '#f7f4ea',
    });
  part.join(
    house([5.2, 4.8, 4], { wall: '#d9b98c', top: '#8a4a3a', door: '#2f7d6b' }, detail, 'glow'),
    { at: [-3.2, 0.05, -1.75] },
  );
  // Soot above the windows that burn.
  if (detail < 2)
    for (const [x, y, z, turn] of [
      [-4.93, 4.45, 0.262, 0],
      [-1.47, 4.45, 0.262, 0],
    ] as const)
      part.add(
        'matte',
        sheet(6, 3, (u, v): Point => [(u - 0.5) * (0.9 - v * 0.5), v * 0.34, 0.012]),
        { at: [x, y, z], turn: [0, turn, 0], colour: '#5d4c3f' },
      );
  part.join(
    house(
      [3, 2.5, 2.2],
      { wall: '#7fa6b8', top: SLATE, door: '#d08a2c', storeys: 1, peak: 1.2 },
      detail,
    ),
    { at: [-4.8, 0.05, -5.5], turn: [0, 0, 0] },
  );
  part.join(fireStation(detail), { at: [7.8, 0.05, -7.6] });
  part.box('matte', [6.2, 0.05, 1.7], { at: [7.6, 0.075, -4.4], colour: '#b5afa4' });
  part.join(bigEngine(detail), { at: [4.2, 0.06, 2.1] });
  part.box('matte', [6, 0.04, 2.6], { at: [4.1, 0.06, 2.1], colour: '#b5afa4' });
  part.join(dog(detail), { at: [1.0, 0.06, 3.5], turn: [0, 0.3, 0] });
  // A red hydrant, and its hose which runs to the engine.
  part.add(
    'gloss',
    lathe(
      [
        [0.2, 0],
        [0.2, 0.08],
        [0.14, 0.1],
        [0.14, 0.5],
        [0.18, 0.54],
        [0.16, 0.66],
        [0.06, 0.76],
        [0, 0.78],
      ],
      pick(detail, 16, 10, 6),
    ),
    { at: [-0.5, 0.06, 3.3], colour: PAINT.yellow },
  );
  if (detail < 2) {
    part.add('gloss', new CylinderGeometry(0.07, 0.07, 0.46, 10), {
      at: [-0.5, 0.46, 3.3],
      turn: [0, 0, Math.PI / 2],
      colour: PAINT.yellow,
    });
    part.add(
      'cloth',
      tube(
        [
          [-0.25, 0.5, 3.3],
          [0.1, 0.2, 3.2],
          [0.4, 0.1, 2.7],
          [0.1, 0.1, 2.1],
          [0.7, 0.1, 1.4],
          [1.5, 0.1, 1.0],
          [2.2, 0.3, 1.2],
          [2.6, 0.7, 1.3],
        ],
        0.06,
        detail,
      ),
      { colour: '#d9b45a' },
    );
  }
  // The name of the Ride, on a board above the front lawn.
  for (const x of [-6.4, -1.2]) bar(part, 'gloss', [x, 0, 3.6], [x, 2.5, 3.6], 0.09, CREAM, 1);
  part.add('gloss', rounded([5.9, 1.05, 0.2], 0.08, detail), {
    at: [-3.8, 2.35, 3.62],
    colour: PAINT.gold,
  });
  part.add('gloss', rounded([5.7, 0.86, 0.2], 0.07, detail), {
    at: [-3.8, 2.35, 3.67],
    colour: RED,
  });
  lettering(
    part,
    'FIRE ENGINES',
    { at: [-3.8, 2.35, 3.79], height: 0.54, colour: CREAM, material: 'gloss' },
    detail,
  );
  if (detail < 2)
    for (let lamp = 0; lamp < 13; lamp++)
      bulb(part, [-6.6 + lamp * 0.467, 2.96, 3.64], 0.06, detail);
  for (const [x, z, size] of [
    [-6.6, 2.6, 0.7],
    [-1.2, 1.9, 0.55],
    [-5.4, 1.6, 0.5],
    [-6.4, -4.4, 0.8],
    [-1.6, -5.9, 0.8],
    [-0.4, -4.7, 0.6],
    [6.6, 0.6, 0.5],
    [11, 2.5, 0.6],
    [11.1, -1.5, 0.6],
  ] as const)
    bush(part, [x, 0.05, z], size, detail);
  if (detail < 2)
    tufts(
      part,
      Array.from({ length: 40 }, (_, index): Flat => [
        Math.sin(index * 2.4) * 11.3,
        index % 2 ? 9.4 + (index % 7) * 0.3 : -11.2,
      ]).filter(([x]) => WAYS.every((way) => Math.abs(way - x) > 1.3)),
      0.05,
      detail,
      [PAINT.red, PAINT.yellow, PAINT.white],
    );
  // Street lamps.
  along(course, pick(detail, 9.2, 9.2, 18), -HALF - 0.55, 0, ([x, , z]) => {
    if (Math.hypot(x - 7, z - 0.2) < 1.2) return;
    bar(part, 'metal', [x, 0, z], [x, 2.7, z], 0.05, '#24406e', detail === 0 ? 1 : 2);
    part.add('bulb', new SphereGeometry(0.17, pick(detail, 12, 8, 5), pick(detail, 8, 6, 4)), {
      at: [x, 2.85, z],
      colour: PAINT.bulb,
    });
    if (detail < 2)
      part.add('metal', new CylinderGeometry(0.02, 0.2, 0.12, 10), {
        at: [x, 3.04, z],
        colour: '#24406e',
      });
  });
  planks(part, [0, 0.11, 9.4], [18, 1.5], '#c99a62', detail, 0.08);
  part.box('gloss', [18, 0.012, 0.1], { at: [0, 0.12, 8.8], colour: PAINT.yellow });
  for (const x of WAYS) planks(part, [x, 0.105, 10.9], [1.8, 1.7], '#c99a62', detail, 0.08);
  // Red pickets with white tops all round.
  const runs: Flat[][] = [
    ...frontRuns(SIZE[0], SIZE[1], WAYS, 0.95),
    [SIZE, [SIZE[0], -SIZE[1]], [-SIZE[0], -SIZE[1]], [-SIZE[0], SIZE[1]]],
  ];
  if (detail === 2) farFence(part, runs, 0.9, RED, 'gloss');
  else
    for (const run of runs)
      run.slice(1).forEach((end, index) => {
        const start = run[index] as Flat;
        const [dx, dz] = [end[0] - start[0], end[1] - start[1]];
        const long = Math.hypot(dx, dz);
        const turn = Math.atan2(-dz, dx);
        for (const y of [0.3, 0.68])
          part.box(
            'gloss',
            [long, 0.07, 0.04],
            { at: [start[0] + dx / 2, y, start[1] + dz / 2], turn: [0, turn, 0], colour: CREAM },
            9,
          );
        const count = Math.round(long / pick(detail, 0.34, 0.6, 1));
        for (let post = 0; post <= count; post++) {
          const share = post / count;
          part.box(
            'gloss',
            [0.12, 0.86, 0.05],
            {
              at: [start[0] + dx * share, 0.45, start[1] + dz * share],
              turn: [0, turn, 0],
              colour: post % 2 ? RED : CREAM,
            },
            9,
          );
        }
      });
  WAYS.forEach((x, index) => archway(part, [x, 0, SIZE[1]], index === 0, detail));
  return part;
}

/** A small open engine for four, with round wings, a brass radiator and a ladder on each side. */
function engine(detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.055, 0.085, 0.18);
  const body = carve(
    0.04,
    blend(
      0.07,
      slab([0, 0.5, 0.06], [0.5, 0.22, 1.1], 0.08),
      slab([0, 0.62, -0.98], [0.36, 0.24, 0.24], 0.1),
      slab([0, 0.82, 1.04], [0.52, 0.3, 0.12], 0.06),
    ),
    slab([0, 0.92, -0.22], [0.44, 0.34, 0.4], 0.05),
    slab([0, 0.98, 0.56], [0.44, 0.34, 0.3], 0.05),
    ...[-0.86, 0.78].flatMap((z) =>
      [-1, 1].map((side) => egg([side * 0.6, 0.24, z], [0.22, 0.31, 0.31])),
    ),
  );
  part.add(
    'gloss',
    sculpt(body, [-0.7, 0.16, -1.36], [0.7, 1.25, 1.32], cell, (x, y) =>
      y < 0.31 ? '#2a2d33' : Math.abs(y - 0.55) < 0.032 && Math.abs(x) > 0.4 ? PAINT.gold : RED,
    ),
  );
  // Two benches with backs.
  for (const [y, z] of [
    [0.6, -0.16],
    [0.68, 0.66],
  ] as Flat[]) {
    part.add('cloth', rounded([0.92, 0.11, 0.42], 0.05, detail), {
      at: [0, y - 0.045, z],
      colour: '#2b2a2e',
    });
    part.add('cloth', rounded([0.92, 0.42, 0.1], 0.05, detail), {
      at: [0, y + 0.23, z + 0.25],
      turn: [0.12, 0, 0],
      colour: '#2b2a2e',
    });
  }
  // Wings over the wheels.
  for (const side of [-1, 1])
    for (const z of [-0.86, 0.78])
      for (const flip of [false, true])
        part.add(
          'gloss',
          sheet(
            pick(detail, 12, 7, 4),
            2,
            (u, v): Point => {
              const angle = (u - 0.5) * 2.7;
              const r = flip ? 0.3 : 0.32;
              return [
                side * (0.42 + (side > 0 ? v : 1 - v) * 0.26),
                0.24 + Math.cos(angle) * r,
                z + Math.sin(angle) * r * (side > 0 ? 1 : 1),
              ];
            },
            flip,
          ),
          { colour: PAINT.gold },
        );
  // The radiator, lamps and bumper.
  part.add('gold', rounded([0.5, 0.42, 0.08], 0.06, detail), {
    at: [0, 0.6, -1.24],
    colour: PAINT.gold,
  });
  part.add('matte', rounded([0.38, 0.3, 0.05], 0.03, detail), {
    at: [0, 0.6, -1.275],
    colour: '#2a2d33',
  });
  if (detail < 2)
    for (let slat = -3; slat <= 3; slat++)
      part.box('gold', [0.018, 0.3, 0.03], { at: [slat * 0.052, 0.6, -1.295], colour: PAINT.gold });
  for (const x of [-0.4, 0.4]) headlamp(part, [x, 0.66, -1.2], 0.09, detail, { ring: PAINT.gold });
  part.add('metal', rounded([1.2, 0.1, 0.08], 0.04, detail), {
    at: [0, 0.34, -1.3],
    colour: PAINT.steel,
  });
  part.add('metal', rounded([1.2, 0.1, 0.08], 0.04, detail), {
    at: [0, 0.34, 1.26],
    colour: PAINT.steel,
  });
  for (const x of [-0.42, 0.42])
    headlamp(part, [x, 0.72, 1.16], 0.05, detail, { facing: 1, colour: '#ff4a34' });
  // The frame that carries the bell, and ladders along the sides.
  for (const x of [-0.24, 0.24])
    bar(part, 'gold', [x, 1.05, 1.13], [x, 1.66, 1.13], 0.025, PAINT.gold, 1);
  bar(part, 'gold', [-0.24, 1.66, 1.13], [0.24, 1.66, 1.13], 0.025, PAINT.gold, 1);
  for (const side of [-1, 1]) {
    const x = side * 0.57;
    for (const y of [0.76, 0.92]) bar(part, 'wood', [x, y, -0.5], [x, y, 1.1], 0.022, '#e0b070', 2);
    for (let rung = 0; rung < pick(detail, 9, 5, 2); rung++) {
      const z = -0.4 + rung * (1.4 / pick(detail, 8, 4, 1));
      bar(part, 'wood', [x, 0.76, z], [x, 0.92, z], 0.014, '#e0b070', 2);
    }
    // A coil of hose at the back.
    if (detail < 2)
      for (const r of [0.13, 0.085])
        part.add('cloth', new TorusGeometry(r, 0.024, 5, pick(detail, 16, 10, 6)), {
          at: [side * 0.26, 0.96, 1.18],
          colour: '#e9dcc0',
        });
  }
  return part;
}

function bell(detail: Detail): Part {
  const part = new Part();
  part.add(
    'gold',
    lathe(
      [
        [0.13, -0.24],
        [0.15, -0.25],
        [0.1, -0.16],
        [0.08, -0.06],
        [0.03, 0],
        [0, 0],
      ],
      pick(detail, 18, 10, 6),
    ),
    { colour: PAINT.gold },
  );
  part.add('gold', new SphereGeometry(0.035, 8, 6), { at: [0, -0.25, 0], colour: '#a87a22' });
  return part;
}

/** Several flames together, for the hole in the roof. */
function bonfire(detail: Detail): Part {
  const part = flame(2.2, detail);
  for (const [x, z, high] of [
    [-0.62, 0.15, 1.35],
    [0.6, 0.05, 1.5],
    [0.05, 0.55, 1.1],
  ] as const)
    part.join(flame(high, detail), { at: [x, -0.1, z], turn: [0, x * 3 + z, -x * 0.25] });
  return part;
}

export default {
  build: (detail) => ({
    static: town(detail),
    'car-0': engine(detail),
    tyre: tyre({ radius: 0.24, wide: 0.2, hub: PAINT.gold, spokes: 6 }, detail),
    'steering-wheel': steering(0.15, PAINT.gold, detail),
    beacon: beacon('#3f7dff', detail, 0.08),
    bell: bell(detail),
    ladder: ladder(detail),
    flame: flame(0.95, detail),
    blaze: bonfire(detail),
  }),
  shading: 0.6,
  isApart: true,
} satisfies ModelSource;
