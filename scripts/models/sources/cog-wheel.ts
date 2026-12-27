import { CylinderGeometry, Path, TorusGeometry } from 'three';
import type { BufferGeometry, Shape } from 'three';
import { circle, cutout, polygon } from '../kit/buildings.ts';
import { PAINT, bar, barrel, rounded, sheet, tube } from '../kit/fairground.ts';
import { Part, between, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { along, around, blob, cycle, drum, hoop, onWheel, surroundings } from '../kit/round.ts';
import type { Point } from '../kit/round.ts';
import { TURN, bench, boardingDeck, glint, globeLamp, nameBoard, turned } from '../kit/wheels.ts';

/** These follow the Ride's definition. */
const RADIUS = 8;
const AXLE = 11.05;
const CABINS = 8;
const SEAT = { x: 0.76, y: -1.75 };
const FLOOR = 0.45;

/** Every cog has teeth of one size, so all of them mesh. Sizes are to the middle of the teeth. */
const RING = { radius: 6.6, teeth: 72, z: 1.55 };
const PINION = { radius: 1.1, teeth: 12, x: 2.45, y: 6.13 - AXLE };
const DRIVER = { radius: 2.2, teeth: 24, z: 2.35 };
const IDLER = { radius: 1.1, teeth: 12, y: 8.34 - AXLE };
const TOOTH = { tip: 0.16, root: 0.21 };

const STEAM = {
  brass: '#c9973f',
  copper: '#b5653a',
  dark: '#7d4527',
  iron: '#3d4046',
  steel: '#7d858c',
  wood: '#6b4028',
  green: '#2f5a4a',
  cream: '#f3e6c4',
  verdigris: '#5f9f8d',
} as const;

/** The outline of a cog. `phase` is the angle of one of its teeth, and `out` is -1 for a ring whose teeth point inwards. */
const teeth = (
  radius: number,
  count: number,
  phase: number,
  out: 1 | -1 = 1,
): (readonly [number, number])[] =>
  Array.from({ length: count }, (_, tooth) => {
    const pitch = TURN / count;
    const middle = phase + tooth * pitch;
    return (
      [
        [-0.31, -TOOTH.root],
        [-0.15, TOOTH.tip],
        [0.15, TOOTH.tip],
        [0.31, -TOOTH.root],
      ] as const
    ).map(([turn, reach]) => {
      const angle = middle + turn * pitch;
      const size = radius + reach * out;
      return [Math.cos(angle) * size, Math.sin(angle) * size] as const;
    });
  }).flat();

const pierce = (shape: Shape, ...holes: Shape[]): Shape => {
  shape.holes.push(...holes.map((hole) => new Path(hole.getPoints(20))));
  return shape;
};

/** Puts a flat shape with its middle at `z`. */
function plate(
  part: Part,
  geometry: BufferGeometry,
  thick: number,
  z: number,
  colour: string,
  material: 'gold' | 'metal' | 'gloss' = 'gold',
  at: readonly [number, number] = [0, 0],
): void {
  part.add(material, geometry, { at: [at[0], at[1], z - thick / 2], colour });
}

/** A cog with a rim, spokes and a boss. */
function cog(
  part: Part,
  {
    radius,
    count,
    phase,
    thick,
    z,
    spokes,
    colour,
    arms,
    boss = 1.6,
  }: {
    radius: number;
    count: number;
    phase: number;
    thick: number;
    z: number;
    spokes: number;
    colour: string;
    arms: string;
    /** How far its middle stands out, as a share of its thickness. */
    boss?: number;
  },
  detail: Detail,
): void {
  const inner = radius * 0.76 - 0.1;
  if (detail === 2) {
    drum(part, 'gold', [0, 0, z], radius, thick, colour, 2);
    return;
  }
  plate(
    part,
    cutout(pierce(polygon(teeth(radius, count, phase)), circle(0, 0, inner)), thick, detail),
    thick,
    z,
    colour,
  );
  drum(part, 'gold', [0, 0, z], radius * 0.2 + 0.06, thick * boss, colour, detail);
  drum(part, 'metal', [0, 0, z], radius * 0.12, thick * boss * 1.03, STEAM.iron, detail);
  around(spokes, (angle) => {
    const [x, y] = onWheel(angle, inner * 0.55, 0);
    part.add('gloss', rounded([0.1 + radius * 0.06, inner * 1.02, thick * 0.6], 0.03, 1), {
      at: [x, y, z],
      turn: [0, 0, angle],
      colour: arms,
    });
  });
}

const contact = Math.atan2(PINION.y, PINION.x);

/** A small cog that turns inside the great ring, with a larger one on the same shaft. */
function driver(side: 1 | -1, face: 1 | -1, detail: Detail): Part {
  const part = new Part();
  const towards = side > 0 ? contact : -Math.PI - contact;
  const pitch = TURN / RING.teeth;
  const off = towards - Math.round(towards / pitch) * pitch;
  const phase = towards - off * (RING.radius / PINION.radius) + Math.PI / PINION.teeth;
  cog(
    part,
    {
      radius: PINION.radius,
      count: PINION.teeth,
      phase,
      thick: 0.3,
      z: 0,
      spokes: 4,
      boss: 0.97,
      colour: STEAM.copper,
      arms: STEAM.iron,
    },
    detail,
  );
  // The larger cog meshes with the idler in the middle.
  const to = Math.atan2(PINION.y - IDLER.y, side * PINION.x);
  const step = TURN / IDLER.teeth;
  const slip = to - (Math.PI / 2 + Math.round((to - Math.PI / 2) / step) * step);
  const large = to + Math.PI + (slip * IDLER.radius) / DRIVER.radius + Math.PI / DRIVER.teeth;
  cog(
    part,
    {
      radius: DRIVER.radius,
      count: DRIVER.teeth,
      phase: large,
      thick: 0.26,
      z: face * (DRIVER.z - RING.z),
      spokes: 6,
      colour: STEAM.brass,
      arms: STEAM.green,
    },
    detail,
  );
  drum(part, 'metal', [0, 0, face * 0.45], 0.16, 1.1, STEAM.steel, detail);
  return part;
}

function idler(detail: Detail): Part {
  const part = new Part();
  cog(
    part,
    {
      radius: IDLER.radius,
      count: IDLER.teeth,
      phase: Math.PI / 2,
      thick: 0.26,
      z: 0,
      spokes: 4,
      colour: STEAM.copper,
      arms: STEAM.iron,
    },
    detail,
  );
  return part;
}

/** Round-headed rivets along a line. */
function rivets(
  part: Part,
  from: Point,
  to: Point,
  count: number,
  size: number,
  detail: Detail,
  colour: string = STEAM.brass,
): void {
  if (detail > 0) return;
  for (let index = 0; index < count; index++)
    part.add('gold', blob(2), { at: along(from, to, (index + 0.5) / count), size, colour });
}

function wheel(detail: Detail): Part {
  const part = new Part();
  for (const side of [-1, 1]) {
    const z = side * RING.z;
    hoop(part, 'gloss', [0, 0, z], RADIUS, 0.15, STEAM.iron, detail);
    hoop(part, 'gold', [0, 0, z + side * 0.1], RADIUS, 0.07, STEAM.brass, detail);
    if (detail < 2) {
      const outline = pierce(circle(0, 0, 7.2), polygon(teeth(RING.radius, RING.teeth, 0, -1)));
      plate(part, cutout(outline, 0.3, detail, pick(detail, 48, 24, 8)), 0.3, z, STEAM.brass);
    } else
      part.add('gold', new TorusGeometry(6.95, 0.25, 4, 32), {
        at: [0, 0, z],
        colour: STEAM.brass,
      });
    around(CABINS * 3, (angle, index) => {
      const isMain = index % 3 === 0;
      bar(
        part,
        'gloss',
        onWheel(angle, 7.1, z),
        onWheel(angle, RADIUS, z),
        isMain ? 0.13 : 0.075,
        isMain ? STEAM.copper : STEAM.iron,
        detail,
      );
      if (detail === 2) return;
      glint(part, onWheel(angle, RADIUS, z + side * 0.2), 0.1, detail);
      glint(part, onWheel(angle + TURN / 48, RADIUS, z + side * 0.2), 0.075, detail);
      if (detail === 0)
        part.add('gold', blob(2), {
          at: onWheel(angle + TURN / 48, 6.97, side * 1.71),
          size: [0.09, 0.09, 0.05],
          colour: '#8a5f22',
        });
      if (isMain)
        drum(part, 'metal', onWheel(angle, RADIUS, side * 1.35), 0.2, 0.2, STEAM.steel, 1);
    });
    // Curved spokes, as in an old mill. They run inside the cogs and outside the cabins.
    around(CABINS, (angle, index) => {
      const line = [1.1, 2.6, 4.2, 5.8, 7.05].map((radius, step) =>
        onWheel(angle + 0.2 + Math.sin((step / 4) * Math.PI) * 0.17, radius, side * 1.29),
      );
      part.add('gloss', tube(line, 0.08, detail), { colour: index % 2 ? STEAM.dark : STEAM.green });
      if (detail < 2) {
        const [ex, ey] = line[4] as Point;
        drum(part, 'gold', [ex, ey, side * 1.33], 0.17, 0.2, STEAM.brass, 1);
        for (const step of [1, 2, 3])
          glint(part, [line[step]?.[0] ?? 0, line[step]?.[1] ?? 0, side * 1.38], 0.07, detail);
      }
    });
    hoop(part, 'gold', [0, 0, side * 1.29], 3.4, 0.06, STEAM.brass, detail);
    drum(part, 'gloss', [0, 0, side * 1.45], 1.35, 0.5, STEAM.iron, detail);
    hoop(part, 'gold', [0, 0, side * 1.72], 1.3, 0.07, STEAM.brass, detail);
    if (detail < 2)
      around(12, (angle) =>
        part.add('gold', blob(1), {
          at: onWheel(angle, 1.05, side * 1.71),
          size: 0.08,
          colour: STEAM.brass,
        }),
      );
  }
  drum(part, 'metal', [0, 0, 0], 0.45, 5.2, STEAM.steel, detail);
  return part;
}

const LIVERIES = [
  { body: STEAM.copper, trim: STEAM.brass, seat: '#7f2430' },
  { body: STEAM.green, trim: STEAM.brass, seat: '#a8752f' },
  { body: '#7a2f33', trim: STEAM.brass, seat: '#2f4f5a' },
  { body: '#35506b', trim: STEAM.brass, seat: '#7f2430' },
] as const;

/** A cabin like a small tramcar, with a copper roof and a stove pipe. */
function cabin({ body, trim, seat }: (typeof LIVERIES)[number], detail: Detail): Part {
  const part = new Part();
  const [w, d] = [1.13, 0.98];
  const [floor, sill, eaves] = [-2.18, -1.3, -0.42];
  part.box('metal', [w * 2, 0.12, d * 2], { at: [0, floor - 0.06, 0], colour: STEAM.iron }, 0.6);
  part.box('wood', [w * 2 - 0.1, 0.02, d * 2 - 0.1], {
    at: [0, floor + 0.01, 0],
    colour: '#8a5a38',
  });
  const high = sill - floor;
  for (const side of [-1, 1]) {
    // Long sides at the front and back, and short ends behind the seats.
    part.add('gloss', rounded([w * 2, high, 0.07], 0.025, detail), {
      at: [0, floor + high / 2, side * d],
      colour: body,
    });
    part.add('gloss', rounded([0.07, high, d * 2], 0.025, detail), {
      at: [side * w, floor + high / 2, 0],
      colour: body,
    });
    bench(
      part,
      {
        at: [side * SEAT.x, SEAT.y, 0],
        turn: (side * Math.PI) / 2,
        wide: 1.78,
        cushion: seat,
        frame: STEAM.wood,
        back: 0.42,
      },
      detail,
    );
    for (const end of [-1, 1])
      bar(
        part,
        'gold',
        [end * w, floor, side * d],
        [end * w, eaves + 0.04, side * d],
        0.05,
        trim,
        detail,
      );
    if (detail === 2) continue;
    part.add('gold', rounded([w * 2 + 0.12, 0.07, 0.13], 0.025, 1), {
      at: [0, sill, side * d],
      colour: trim,
    });
    part.add('gold', rounded([0.13, 0.07, d * 2 + 0.12], 0.025, 1), {
      at: [side * w, sill, 0],
      colour: trim,
    });
    part.add('gold', rounded([w * 2 + 0.1, 0.06, 0.11], 0.025, 1), {
      at: [0, floor + 0.03, side * d],
      colour: trim,
    });
    for (const x of [-0.42, 0.42])
      bar(part, 'gold', [x, sill, side * d], [x, eaves, side * d], 0.026, trim, 1);
    bar(part, 'gold', [side * w, sill, 0], [side * w, eaves, 0], 0.026, trim, 1);
    // A cog on the door, with a gauge set in the middle.
    const badge = new Part();
    badge.add('gold', cutout(polygon(teethOf(0.27, 12)), 0.035, 1), { colour: trim });
    badge.add('gloss', new CylinderGeometry(0.16, 0.16, 0.03, 18), {
      at: [0, 0, 0.045],
      turn: [Math.PI / 2, 0, 0],
      colour: STEAM.cream,
    });
    badge.box('gloss', [0.02, 0.13, 0.01], {
      at: [0.03, 0.03, 0.066],
      turn: [0, 0, -0.7],
      colour: '#a02a22',
    });
    part.join(badge, {
      at: [0, floor + high * 0.52, side * (d + 0.035)],
      turn: [0, side > 0 ? 0 : Math.PI, 0],
    });
    rivets(
      part,
      [-w, sill - 0.12, side * (d + 0.035)],
      [w, sill - 0.12, side * (d + 0.035)],
      12,
      0.026,
      detail,
    );
    rivets(
      part,
      [side * (w + 0.035), sill - 0.12, -d],
      [side * (w + 0.035), sill - 0.12, d],
      10,
      0.026,
      detail,
    );
    rivets(
      part,
      [side * (w + 0.035), floor + 0.14, -d],
      [side * (w + 0.035), floor + 0.14, d],
      10,
      0.026,
      detail,
    );
    // A lamp at each end.
    part.add('bulb', blob(1), {
      at: [side * (w + 0.06), -0.55, 0],
      size: [0.07, 0.1, 0.07],
      colour: PAINT.bulb,
    });
  }
  // An arched roof of copper sheets, with ribs over the joints.
  const arch =
    (lift: number, over: number) =>
    (u: number, v: number): Point => {
      const x = (u - 0.5) * 2 * (w + over);
      return [
        x,
        eaves + lift + 0.34 * Math.sqrt(Math.max(0, 1 - (x / (w + over)) ** 2 * 0.96)),
        (0.5 - v) * 2 * (d + over * 0.5),
      ];
    };
  const steps = pick(detail, 20, 12, 5);
  part.add('gold', sheet(steps, pick(detail, 4, 2, 1), arch(0, 0.09)), { colour: STEAM.copper });
  part.add('wood', sheet(steps, 1, arch(-0.05, 0.05), true), { colour: STEAM.wood });
  for (const side of [-1, 1]) {
    const gable = polygon([
      ...Array.from({ length: 13 }, (_, index) => {
        const [x, y] = arch(-0.01, 0.07)(index / 12, 0);
        return [x, y] as const;
      }).reverse(),
    ]);
    part.add('gloss', cutout(gable, 0.05, 2), { at: [0, 0, side * d - 0.025], colour: body });
    bar(part, 'metal', [0, 0, side * 0.6], [0, 0, side * 1.38], 0.075, STEAM.steel, detail);
    bar(part, 'metal', [0, 0, side * 0.92], [-0.5, -0.17, side * 0.92], 0.05, STEAM.iron, detail);
    bar(part, 'metal', [0, 0, side * 0.92], [0.5, -0.17, side * 0.92], 0.05, STEAM.iron, detail);
  }
  if (detail < 2) {
    for (const v of [0.02, 0.35, 0.65, 0.98]) {
      const line = Array.from({ length: 9 }, (_, index) => arch(0.012, 0.09)(index / 8, v));
      part.add('gold', tube(line, 0.026, 2), { colour: trim });
    }
    turned(
      part,
      'metal',
      [
        [0.09, 0],
        [0.09, 0.44],
        [0.14, 0.46],
        [0.15, 0.56],
        [0.1, 0.6],
        [0.02, 0.6],
      ],
      STEAM.iron,
      detail,
      [0.72, -0.22, 0.45],
      14,
    );
    part.add('gold', new TorusGeometry(0.095, 0.02, 5, 14), {
      at: [0.72, 0.02, 0.45],
      turn: [Math.PI / 2, 0, 0],
      colour: trim,
    });
  }
  drum(part, 'metal', [0, 0, 0], 0.16, 1.3, STEAM.iron, detail);
  return part;
}

/** A small cog for badges. */
function teethOf(radius: number, count: number): (readonly [number, number])[] {
  return Array.from({ length: count * 4 }, (_, index) => {
    const angle = ((index + 0.5) / (count * 4)) * TURN;
    const size = index % 4 < 2 ? radius : radius * 0.82;
    return [Math.cos(angle) * size, Math.sin(angle) * size] as const;
  });
}

/** An iron girder: two flanges with a zigzag between them. */
function girder(
  part: Part,
  from: Point,
  to: Point,
  wide: number,
  colour: string,
  detail: Detail,
): void {
  const { length, ...placing } = between(from, to);
  const beam = new Part();
  for (const side of [-1, 1]) {
    beam.box('gloss', [0.13, length, 0.42], { at: [side * (wide / 2), 0, 0], colour }, 1.4);
    if (detail === 0)
      for (let index = 0; index < length / 0.42; index++)
        beam.add('gold', blob(2), {
          at: [side * (wide / 2 + 0.07), (index + 0.5) * 0.42 - length / 2, 0.12],
          size: 0.045,
          colour: STEAM.brass,
        });
  }
  const bays = Math.round(length / (wide * 1.15));
  if (detail === 2) beam.box('gloss', [wide, length, 0.1], { colour });
  else
    for (let bay = 0; bay < bays; bay++)
      for (const lean of [-1, 1])
        bar(
          beam,
          'gloss',
          [(lean * wide) / 2, (bay / bays - 0.5) * length, lean * 0.04],
          [(-lean * wide) / 2, ((bay + 1) / bays - 0.5) * length, lean * 0.04],
          0.045,
          STEAM.dark,
          2,
        );
  part.join(beam, placing);
}

/** The face of the clock, which hides the end of the axle. */
function clock(part: Part, z: number, detail: Detail): void {
  const at: Point = [0, AXLE, z];
  drum(part, 'gloss', at, 1.85, 0.3, STEAM.iron, detail);
  hoop(part, 'gold', [0, AXLE, z + 0.15], 1.82, 0.13, STEAM.brass, detail);
  drum(part, 'glow', [0, AXLE, z + 0.13], 1.68, 0.08, STEAM.cream, detail);
  if (detail === 2) return;
  hoop(part, 'gold', [0, AXLE, z + 0.18], 1.1, 0.025, STEAM.brass, 1);
  for (let hour = 0; hour < 12; hour++) {
    const angle = (hour / 12) * TURN;
    const isQuarter = hour % 3 === 0;
    for (const shift of isQuarter ? [-0.055, 0.055] : [0])
      part.box('gloss', [0.055, isQuarter ? 0.4 : 0.28, 0.03], {
        at: [
          Math.sin(angle) * 1.36 + Math.cos(angle) * shift,
          AXLE + Math.cos(angle) * 1.36 - Math.sin(angle) * shift,
          z + 0.185,
        ],
        turn: [0, 0, -angle],
        colour: STEAM.iron,
      });
  }
  around(24, (angle) =>
    glint(part, [Math.sin(angle) * 1.98, AXLE + Math.cos(angle) * 1.98, z + 0.12], 0.075, detail),
  );
}

/** A clock hand that points up, with its pin at the origin. */
function hand(long: number, wide: number, detail: Detail): Part {
  const part = new Part();
  const outline = polygon([
    [-wide * 0.35, -0.22],
    [wide * 0.35, -0.22],
    [wide * 0.4, long * 0.55],
    [wide, long * 0.66],
    [0, long],
    [-wide, long * 0.66],
    [-wide * 0.4, long * 0.55],
  ]);
  part.add('gloss', cutout(outline, 0.035, detail), { colour: '#7f1f1f' });
  drum(part, 'gold', [0, 0, 0.03], wide * 1.1, 0.06, STEAM.brass, detail);
  return part;
}

/** A copper boiler on a brick bed, with a fire, a gauge and a tall chimney. */
function boiler(part: Part, [x, y, z]: Point, detail: Detail): void {
  part.box('matte', [2.4, 0.7, 1.7], { at: [x, y + 0.35, z], colour: '#8b4a38' }, 0.5);
  if (detail === 0)
    for (let row = 0; row < 3; row++)
      for (let index = 0; index < 6; index++)
        part.box('matte', [0.36, 0.19, 0.03], {
          at: [x + (index - 2.5 + (row % 2) * 0.3) * 0.38, y + 0.14 + row * 0.22, z + 0.855],
          colour: cycle(['#a35a45', '#93503d', '#ad6650'], index + row),
        });
  const lying: Point = [0, 0, Math.PI / 2];
  turned(
    part,
    'gold',
    [
      [0, -1.42],
      [0.5, -1.36],
      [0.86, -1.15],
      [0.92, -1.0],
      [0.92, 1.0],
      [0.86, 1.15],
      [0.5, 1.36],
      [0, 1.42],
    ],
    STEAM.copper,
    detail,
    [0, 0, 0],
    32,
  );
  // The shell above was turned about Y, so it is laid on its side here.
  const shape = part.shapes.get('gold')?.pop();
  if (shape) part.add('gold', shape, { at: [x, y + 1.5, z], turn: lying, colour: STEAM.copper });
  for (const dx of [-1, -0.35, 0.35, 1]) {
    part.add(
      'gold',
      new TorusGeometry(0.93, 0.05, pick(detail, 6, 4, 3), pick(detail, 32, 18, 9)),
      { at: [x + dx, y + 1.5, z], turn: [0, Math.PI / 2, 0], colour: STEAM.brass },
    );
    if (detail === 0)
      around(14, (angle) =>
        part.add('gold', blob(2), {
          at: [x + dx + 0.1, y + 1.5 + Math.cos(angle) * 0.93, z + Math.sin(angle) * 0.93],
          size: 0.035,
          colour: STEAM.brass,
        }),
      );
  }
  turned(
    part,
    'metal',
    [
      [0.36, 0],
      [0.3, 0.3],
      [0.26, 2.7],
      [0.4, 2.95],
      [0.42, 3.1],
      [0.3, 3.12],
      [0.28, 2.9],
    ],
    STEAM.iron,
    detail,
    [x + 0.75, y + 2.25, z],
    20,
  );
  turned(
    part,
    'gold',
    [
      [0.28, 0],
      [0.34, 0.16],
      [0.2, 0.42],
      [0.06, 0.5],
      [0, 0.5],
    ],
    STEAM.brass,
    detail,
    [x - 0.55, y + 2.35, z],
    18,
  );
  for (const [dy, dx, size] of [
    [5.6, 0.75, 0.32],
    [6.15, 0.95, 0.45],
    [6.75, 1.35, 0.6],
    [6.9, 0.8, 0.42],
  ] as const)
    part.add('matte', blob(detail, 14), {
      at: [x + dx, y + dy, z],
      size: [size, size * 0.85, size * 0.9],
      colour: '#e9e7e2',
    });
  if (detail === 2) return;
  // The fire door, glowing.
  part.add('metal', rounded([0.78, 0.5, 0.08], 0.03, 1), {
    at: [x - 0.4, y + 0.36, z + 0.88],
    colour: STEAM.iron,
  });
  part.add('glow', rounded([0.56, 0.3, 0.05], 0.02, 1), {
    at: [x - 0.4, y + 0.36, z + 0.915],
    colour: '#ff8a33',
  });
  for (const dx of [-0.16, 0, 0.16])
    bar(
      part,
      'metal',
      [x - 0.4 + dx, y + 0.2, z + 0.95],
      [x - 0.4 + dx, y + 0.52, z + 0.95],
      0.018,
      STEAM.iron,
      2,
    );
  for (const dx of [-0.65, 0, 0.65]) {
    drum(part, 'gold', [x + dx, y + 1.62, z + 0.95], 0.19, 0.1, STEAM.brass, 1);
    drum(part, 'glow', [x + dx, y + 1.62, z + 1.0], 0.15, 0.03, STEAM.cream, 1);
    part.box('gloss', [0.018, 0.12, 0.012], {
      at: [x + dx + 0.02, y + 1.65, z + 1.02],
      turn: [0, 0, dx * 2 - 0.4],
      colour: '#a02a22',
    });
  }
  for (const lump of Array.from({ length: pick(detail, 34, 14, 0) }, (_, index) => index)) {
    const [out, angle] = [Math.sqrt(lump / 34) * 0.62, lump * 2.4];
    part.add('matte', blob(2), {
      at: [
        x - 1.9 + Math.sin(angle) * out,
        y + 0.1 + (0.62 - out) * 0.7,
        z + 0.5 + Math.cos(angle) * out,
      ],
      turn: [lump, lump, 0],
      size: 0.13 + random() * 0.05,
      colour: cycle(['#25262a', '#303238', '#1c1d20'], lump),
    });
  }
}

function base(detail: Detail): Part {
  const part = new Part();
  for (const side of [-1, 1]) {
    const crown: Point = [0, AXLE, side * 2.95];
    for (const leg of [-1, 1]) {
      const foot: Point = [leg * 5.5, 0.3, side * 4.55];
      girder(part, foot, crown, 0.62, STEAM.iron, detail);
      part.add('matte', rounded([1.5, 0.4, 1.4], 0.06, detail), {
        at: [foot[0], 0.2, foot[2]],
        colour: '#8b4a38',
      });
      // The bearing for the shaft of the cogs, held out from the girder.
      const [px, py] = [leg * PINION.x, AXLE + PINION.y];
      const [, , gz] = along(foot, crown, (py - 0.3) / (AXLE - 0.3));
      bar(
        part,
        'metal',
        [px, py, side * 2.5],
        [px, py, gz + side * 0.3],
        0.13,
        STEAM.steel,
        detail,
      );
      drum(part, 'gold', [px, py, gz + side * 0.28], 0.34, 0.24, STEAM.brass, detail);
      if (detail === 2) continue;
      for (let light = 1; light < 14; light++) {
        const [x, y, z] = along(foot, crown, light / 14);
        glint(part, [x, y, z + side * 0.27], 0.075, detail);
      }
    }
    const tie = along([5.5, 0.3, side * 4.55], crown, 0.36);
    girder(part, [-tie[0], tie[1], tie[2]], [tie[0], tie[1], tie[2]], 0.5, STEAM.iron, detail);
    // A bracket carries the middle cog.
    bar(
      part,
      'metal',
      [0, IDLER.y + AXLE, side * 2.35],
      [0, IDLER.y + AXLE, side * 3.35],
      0.13,
      STEAM.steel,
      detail,
    );
    for (const leg of [-1, 1])
      bar(
        part,
        'gloss',
        [0, IDLER.y + AXLE, side * 3.32],
        [leg * 1.35, IDLER.y + AXLE, side * 3.32],
        0.1,
        STEAM.iron,
        detail,
      );
    drum(part, 'gloss', [0, AXLE, side * 2.95], 1.0, 0.9, STEAM.iron, detail);
    if (side < 0) {
      drum(part, 'gold', [0, AXLE, -3.45], 0.8, 0.2, STEAM.brass, detail);
      if (detail < 2)
        part.add('gold', cutout(polygon(teethOf(1.35, 16)), 0.16, detail), {
          at: [0, AXLE, -3.58],
          colour: STEAM.copper,
        });
    }
  }
  clock(part, 3.5, detail);
  boardingDeck(
    part,
    {
      half: 6.1,
      front: 3.55,
      back: -2.7,
      top: FLOOR,
      mouth: 2.0,
      guard: 1.95,
      ways: [-4.5, 4.5],
      edge: '#8b4a38',
      boards: '#8a5f3f',
      mat: STEAM.iron,
      material: 'matte',
    },
    detail,
  );
  surroundings(
    part,
    { halfWidth: 11.7, halfDepth: 5.7, entrance: -4.5, exit: 4.5, until: 4.3 },
    detail,
  );
  nameBoard(
    part,
    'COG WHEEL',
    {
      at: [0, 1.7, 5.7],
      wide: 4.8,
      high: 0.95,
      board: STEAM.dark,
      ink: STEAM.brass,
      edge: PAINT.gold,
    },
    detail,
  );
  if (detail < 2) {
    for (const y of [1.33, 2.07]) rivets(part, [-2.3, y, 5.77], [2.3, y, 5.77], 20, 0.035, detail);
    // Three cogs mesh along the top of the sign.
    for (const [x, radius, count, colour] of [
      [-1.05, 0.5, 12, STEAM.copper],
      [0, 0.62, 15, STEAM.brass],
      [1.05, 0.5, 12, STEAM.copper],
    ] as const) {
      plate(
        part,
        cutout(pierce(polygon(teethOf(radius, count)), circle(0, 0, radius * 0.45)), 0.14, detail),
        0.14,
        5.7,
        colour,
        'gold',
        [x, 2.72],
      );
      hoop(part, 'gold', [x, 2.72, 5.7], radius * 0.45, 0.05, STEAM.steel, 1);
    }
  }
  boiler(part, [8.9, 0, -2.9], detail);
  // A copper pipe brings the steam to the wheel.
  const pipe: Point[] = [
    [7.5, 1.5, -2.9],
    [6.9, 1.5, -2.9],
    [6.6, 1.5, -3.2],
    [6.6, 2.4, -3.6],
    [6.4, 3.1, -3.9],
    [4.4, 3.1, -4.3],
  ];
  part.add('gold', tube(pipe, 0.14, detail), { colour: STEAM.copper });
  if (detail < 2) {
    drum(part, 'gold', [6.6, 2.0, -3.4], 0.24, 0.12, STEAM.brass, 1);
    part.add('gloss', new TorusGeometry(0.26, 0.04, 6, 18), {
      at: [6.6, 2.0, -3.05],
      colour: '#a02a22',
    });
    bar(part, 'metal', [6.6, 2.0, -3.4], [6.6, 2.0, -3.05], 0.035, STEAM.steel, 1);
  }
  // A heap of worn-out cogs, half sunk in the ground, with flowers growing through.
  for (const [x, y, z, radius, count, lean, turn, colour] of [
    [-9.2, 0.75, -2.7, 1.5, 18, -0.25, 0.25, STEAM.verdigris],
    [-7.7, 0.45, -1.9, 0.95, 12, -0.2, -0.3, STEAM.copper],
    [-10.4, 0.4, -1.5, 0.8, 12, -0.3, 0.6, STEAM.brass],
    [9.6, 0.5, 2.6, 1.0, 12, -0.2, -0.4, STEAM.verdigris],
  ] as const) {
    const old = new Part();
    if (detail === 2) drum(old, 'gold', [0, 0, 0], radius, 0.25, colour, 2);
    else
      cog(
        old,
        { radius, count, phase: 0.1, thick: 0.25, z: 0, spokes: 5, colour, arms: colour },
        detail,
      );
    part.join(old, { at: [x, y, z], turn: [lean, turn, 0] });
  }
  for (const [x, z] of [
    [-8.9, 1.2],
    [-10.2, 3.4],
    [-7.6, 3.2],
    [10.3, 0.4],
    [8.2, 3.6],
  ] as const) {
    for (let index = 0; index < pick(detail, 9, 5, 2); index++) {
      const [dx, dz] = [
        Math.sin(index * 2.4) * 0.16 * Math.sqrt(index) * 1.4,
        Math.cos(index * 2.4) * 0.16 * Math.sqrt(index) * 1.4,
      ];
      const tall = 0.35 + random() * 0.45;
      bar(
        part,
        'leaf',
        [x + dx * 0.4, 0, z + dz * 0.4],
        [x + dx, tall, z + dz],
        0.022,
        '#4d7f45',
        2,
      );
      part.add('gloss', blob(2), {
        at: [x + dx, tall, z + dz],
        size: [0.12, 0.09, 0.12],
        colour: cycle(['#d9803a', '#e8b04a', '#b8433a'], index),
      });
      if (detail === 0)
        for (const lean of [-1, 1])
          part.add('leaf', blob(2), {
            at: [x + dx * 0.6 + lean * 0.1, tall * 0.4, z + dz * 0.6],
            turn: [0, index, lean * 0.6],
            size: [0.17, 0.025, 0.06],
            colour: '#5b9150',
          });
    }
  }
  for (const [x, z] of [
    [-10.9, 5],
    [10.9, 5],
    [-6.9, 4.9],
    [6.9, 4.9],
  ] as const)
    globeLamp(part, [x, 0, z], 2.5, STEAM.iron, detail);
  for (const [x, z] of [
    [7.6, 1.0],
    [8.3, 0.6],
    [7.9, 0.1],
  ] as const)
    barrel(part, [x, 0, z], 0.85, detail);
  return part;
}

export default {
  build: (detail) => ({
    static: base(detail),
    wheel: wheel(detail),
    ...Object.fromEntries(
      LIVERIES.map((livery, index) => [`cabin-${index}`, cabin(livery, detail)]),
    ),
    'gear-0': driver(-1, 1, detail),
    'gear-1': driver(1, 1, detail),
    'gear-2': idler(detail),
    'gear-3': driver(-1, -1, detail),
    'gear-4': driver(1, -1, detail),
    'gear-5': idler(detail),
    'gear-6': hand(0.95, 0.13, detail),
    'gear-7': hand(1.45, 0.1, detail),
  }),
  shading: 0.5,
  isApart: true,
} satisfies ModelSource;
