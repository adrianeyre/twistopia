import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import line from '../../../src/simulation/content/rides/airship-line.json' with { type: 'json' };
import { cutout, smooth, soft } from '../kit/buildings.ts';
import {
  PAINT,
  bar,
  beam,
  bulb,
  finial,
  flag,
  lathe,
  planks,
  rounded,
  tube,
} from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { lettering, polar, roof } from '../kit/round.ts';
import { platform } from '../kit/rustic.ts';
import { ball, sculpt } from '../kit/sculpt.ts';
import {
  LYING,
  clockFace,
  dome,
  frontage,
  gunwale,
  helm,
  hullOf,
  lamp,
  pane,
  posy,
  propeller,
  seat,
  shadeTree,
  sign,
  turned,
} from '../kit/waterways-rides.ts';
import type { Hull, Point } from '../kit/waterways-rides.ts';

const [WAY_IN, WAY_OUT] = [-6, 6];
/** Where the airships stop: along X, with the floor of the gondola level with the platform. */
const LINE_Z = -1.5;
const LEVEL = line.motion.track.station;
const DECK = LEVEL + 0.13;
/** The propellers pass above the platform, so its edge can reach in close to the gondola. */
const NEAR = LINE_Z + 1.12;
const [RED, NAVY, CREAM, SILVER] = ['#b5402f', '#22384f', '#f8efd9', '#dbe1e5'];
const GOLD = PAINT.gold;
const TOWER = { x: 0, z: -6.1, gallery: 11.2 } as const;

/** The gas bag, along Z with its nose at -Z. Its middle is at 0. */
function envelope(detail: Detail): Part {
  const part = new Part();
  const [half, radius] = [5.1, 1.72];
  const shape = (share: number): readonly [number, number] => {
    const angle = Math.PI * share;
    const along = Math.cos(angle);
    return [
      Math.max(0.002, radius * Math.sin(angle) ** 0.78 * (1 + 0.1 * along - 0.06 * along ** 2)),
      half * along,
    ];
  };
  const own = new Part();
  if (detail === 2) {
    const rows = 9;
    const line = Array.from({ length: rows + 1 }, (_, row) => shape(1 - row / rows));
    own.add('gloss', lathe(line, 12), { colour: SILVER });
  } else {
    roof(
      own,
      {
        outline: (share) => {
          const [out, along] = shape(share);
          return [out, along];
        },
        panels: 16,
        material: 'gloss',
        colours: [SILVER, '#c3ccd3'],
        puff: 0,
      },
      detail,
    );
  }
  part.join(own, { turn: [-Math.PI / 2, 0, 0] });
  const sides = pick(detail, 48, 26, 14);
  // Hoops round the bag, gold and red.
  for (const [share, thick, colour] of [
    [0.17, 0.05, GOLD],
    [0.22, 0.035, RED],
    [0.36, 0.022, GOLD],
    [0.64, 0.022, GOLD],
    [0.78, 0.035, RED],
    [0.83, 0.05, GOLD],
  ] as const) {
    if (detail === 2 && thick < 0.03) continue;
    const [out, along] = shape(share);
    part.add('gloss', new TorusGeometry(out + 0.008, thick, pick(detail, 6, 4, 3), sides), {
      at: [0, 0, -along],
      colour,
    });
  }
  // Seams from nose to tail.
  if (detail < 2) {
    for (let seam = 0; seam < 16; seam++) {
      const angle = (seam / 16) * Math.PI * 2;
      const steps = pick(detail, 18, 9, 1);
      part.add(
        'gold',
        tube(
          Array.from({ length: steps + 1 }, (_, index): Point => {
            const [out, along] = shape(0.04 + (index / steps) * 0.92);
            return [Math.sin(angle) * (out + 0.004), Math.cos(angle) * (out + 0.004), -along];
          }),
          0.014,
          2,
        ),
        { colour: '#a8894a' },
      );
    }
  }
  part.add('gold', new SphereGeometry(0.42, pick(detail, 24, 13, 8), pick(detail, 14, 8, 5)), {
    at: [0, 0, -half + 0.33],
    size: [1, 1, 0.9],
    colour: GOLD,
  });
  part.add('gold', new TorusGeometry(0.1, 0.03, pick(detail, 7, 4, 3), pick(detail, 18, 10, 7)), {
    at: [0, 0, -half - 0.13],
    turn: [0, Math.PI / 2, 0],
    colour: GOLD,
  });
  // Four swept fins at the tail.
  const fin = smooth([
    [0.55, 2.9],
    [1.3, 3.35],
    [1.8, 4.15],
    [1.82, 4.75],
    [1.45, 4.95],
    [0.9, 4.75],
    [0.2, 4.95],
    [0.1, 4.2],
  ]);
  for (let index = 0; index < 4; index++) {
    const own = new Part();
    own.add('gloss', cutout(fin, 0.09, detail), { at: [0, 0, -0.045], colour: RED });
    const upright = new Part();
    // The fin is drawn flat with its span along X, so stand its length along Z.
    upright.join(own, { turn: [Math.PI / 2, 0, 0] });
    part.join(upright, { turn: [0, 0, (index * Math.PI) / 2] });
  }
  return part;
}

/** An airship. The way through the sky is at 0, under its gondola, and it flies along -Z. */
function airship(detail: Detail): Part {
  const part = new Part();
  const middle = 3.92;
  part.join(envelope(detail), { at: [0, middle, 0] });
  for (const side of [-1, 1]) {
    lettering(
      part,
      'TWISTOPIA',
      {
        at: [side * 1.735, middle, 0],
        turn: (side * Math.PI) / 2,
        height: 0.5,
        colour: NAVY,
        material: 'gloss',
      },
      detail,
    );
    // A row of lamps on each side, low on the bag.
    for (let light = 0; light < 13; light++) {
      const z = -2.7 + light * 0.45;
      const out = 1.72 - (z / 5.1) ** 2 * 0.5;
      bulb(part, [side * out * 0.86, middle - out * 0.52, z], 0.045, detail);
    }
  }
  const hull: Hull = {
    length: 5.9,
    width: 1.96,
    rim: 0.78,
    keel: -0.62,
    floor: 0.13,
    sheer: [0.34, 0.22],
    ends: [0, 0.5],
    taper: [0.36, 0.26],
    square: 2.5,
    outside: (_x, y) => (y > 0.32 ? '#8a5530' : '#7a4a2a'),
    inside: '#c08d58',
    edge: GOLD,
    edgeMaterial: 'gold',
    material: 'wood',
  };
  const boat = new Part();
  hullOf(boat, hull, detail);
  for (const side of [-1, 1]) {
    const count = pick(detail, 24, 12, 6);
    for (const [low, thick, colour] of [
      [0.2, 0.035, CREAM],
      [0.62, 0.02, GOLD],
    ] as const) {
      if (detail === 2 && colour === GOLD) continue;
      boat.add(
        'gloss',
        tube(
          Array.from({ length: count + 1 }, (_, index): Point => {
            const v = 0.03 + (index / count) * 0.94;
            const { half, rim } = gunwale(hull, v);
            return [
              side * (half * (low > 0.5 ? 0.985 : 1) + 0.008),
              rim - low,
              (v - 0.5) * hull.length,
            ];
          }),
          thick,
          detail === 0 ? 1 : 2,
        ),
        { colour },
      );
    }
    // Portholes that glow.
    for (const z of [-1.2, -0.4, 0.4, 1.2]) {
      const { half } = gunwale(hull, z / hull.length + 0.5);
      boat.add('bulb', new CylinderGeometry(0.1, 0.1, 0.04, pick(detail, 18, 10, 6)), {
        at: [side * (half + 0.0), 0.37, z],
        turn: [0, 0, Math.PI / 2],
        colour: '#ffd98a',
      });
      if (detail < 2) {
        boat.add(
          'gold',
          new TorusGeometry(0.11, 0.025, pick(detail, 6, 4, 3), pick(detail, 20, 11, 7)),
          {
            at: [side * (half + 0.015), 0.37, z],
            turn: [0, Math.PI / 2, 0],
            colour: GOLD,
          },
        );
      }
    }
  }
  part.join(boat, { at: [0, 0, 0.1] });
  planks(part, [0, 0.16, 0.3], [1.5, 4.0], '#c89a63', detail, 0.04);
  for (const { x, y, z } of line.motion.seats) {
    seat(
      part,
      { at: [x, y, z], width: 0.62, back: 0.5, colour: x < 0 ? RED : NAVY, legs: 0.36 },
      detail === 0 ? 1 : 2,
    );
  }
  // A curved wooden beam under the bag carries the gondola on struts and ropes.
  for (const side of [-1, 1]) {
    part.add(
      'wood',
      tube(
        Array.from({ length: 9 }, (_, index): Point => {
          const z = -3 + index * 0.75;
          return [side * 0.72, middle - 1.6 + (z / 5.1) ** 2 * 0.62, z];
        }),
        0.055,
        detail === 0 ? 1 : 2,
      ),
      { colour: '#6b4527' },
    );
    for (const z of [-1.95, -0.2, 0.75, 2.35]) {
      const lift = middle - 1.6 + (z / 5.1) ** 2 * 0.62;
      const { half, rim } = gunwale(hull, (z - 0.1) / hull.length + 0.5);
      bar(
        part,
        'metal',
        [side * (half - 0.05), rim, z],
        [side * 0.72, lift, z],
        0.026,
        GOLD,
        detail,
      );
      if (detail === 2) continue;
      for (const way of [-1, 1]) {
        bar(
          part,
          'cloth',
          [side * (half - 0.05), rim, z],
          [side * 0.72, lift, z + way * 0.6],
          0.01,
          '#e6d4ad',
          2,
        );
      }
    }
    // An engine on an arm on each side, in front of its propeller.
    const [hub] = line.motion.wheels.filter(({ x }) => x * side > 0);
    if (!hub) continue;
    part.add(
      'gloss',
      turned(
        [
          [0, -0.55],
          [0.13, -0.46],
          [0.2, -0.15],
          [0.19, 0.2],
          [0.1, 0.42],
        ],
        detail,
        24,
      ),
      { at: [hub.x, hub.y, hub.z - 0.5], turn: [Math.PI / 2, 0, 0], colour: RED },
    );
    part.add('gold', new TorusGeometry(0.2, 0.02, 4, pick(detail, 22, 12, 7)), {
      at: [hub.x, hub.y, hub.z - 0.55],
      colour: GOLD,
    });
    for (const dz of [-0.65, -0.3]) {
      bar(
        part,
        'metal',
        [side * 0.86, 0.72, hub.z + dz],
        [hub.x - side * 0.1, hub.y - 0.1, hub.z + dz],
        0.035,
        PAINT.iron,
        detail,
      );
    }
    bar(
      part,
      'metal',
      [side * 0.72, 2.38, hub.z - 0.5],
      [hub.x - side * 0.05, hub.y + 0.1, hub.z - 0.5],
      0.025,
      PAINT.iron,
      detail,
    );
  }
  // The captain's wheel, a searchlight at the bow and a flag at the stern.
  part.add('wood', soft([0.12, 0.72, 0.12], 0.03, detail), {
    at: [0, 0.5, -2.05],
    colour: '#6b4527',
  });
  part.join(helm(0.24, detail), { at: [0, 0.9, -1.95] });
  part.add('gold', new CylinderGeometry(0.2, 0.13, 0.28, pick(detail, 22, 12, 7)), {
    at: [0, 1.25, -2.62],
    turn: [-Math.PI / 2, 0, 0],
    colour: GOLD,
  });
  part.add('bulb', new CylinderGeometry(0.17, 0.17, 0.03, pick(detail, 22, 12, 7)), {
    at: [0, 1.25, -2.77],
    turn: LYING,
    colour: PAINT.bulb,
  });
  bar(part, 'metal', [0, 0.9, -2.6], [0, 1.2, -2.6], 0.035, PAINT.iron, detail);
  flag(part, [0, 0.95, 2.95], 0.75, RED, detail);
  // Sandbags hang over the side.
  for (const side of [-1, 1]) {
    for (const z of [-1.05, 0.25, 1.45]) {
      const { half, rim } = gunwale(hull, (z - 0.1) / hull.length + 0.5);
      bar(
        part,
        'cloth',
        [side * (half + 0.03), rim, z],
        [side * (half + 0.09), rim - 0.62, z],
        0.012,
        '#e6d4ad',
        2,
      );
      part.add('cloth', new SphereGeometry(0.12, pick(detail, 12, 8, 5), pick(detail, 9, 6, 4)), {
        at: [side * (half + 0.1), rim - 0.74, z],
        size: [0.9, 1.3, 0.9],
        colour: '#cbb48a',
      });
    }
  }
  return part;
}

/** Half the width of the mast at a height. */
const spread = (y: number) => 0.62 + 0.95 * Math.max(0, 1 - y / TOWER.gallery) ** 1.9;

/** The mooring mast: an iron tower with stairs inside it, a glass gallery and a great lamp. */
function mast(detail: Detail): Part {
  const part = new Part();
  const top = TOWER.gallery;
  const levels = pick(detail, 11, 8, 4);
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ] as const;
  const at = (corner: number, y: number): Point => {
    const [x, z] = corners[corner % 4] as readonly [number, number];
    return [x * spread(y), y, z * spread(y)];
  };
  for (let corner = 0; corner < 4; corner++) {
    const steps = pick(detail, 14, 8, 4);
    part.add(
      'gloss',
      tube(
        Array.from({ length: steps + 1 }, (_, index) => at(corner, (index / steps) * top)),
        0.11,
        detail,
      ),
      { colour: RED },
    );
    const [x, , z] = at(corner, 0);
    part.add('matte', soft([0.7, 0.5, 0.7], 0.06, detail), { at: [x, 0.2, z], colour: '#d8d0bf' });
    for (let level = 0; level < levels; level++) {
      const share = (index: number) => (index / levels) ** 0.92 * top;
      const [low, high] = [share(level) + (level ? 0 : 0.35), share(level + 1)];
      const thin = detail === 0 ? 1 : 2;
      bar(part, 'metal', at(corner, high), at(corner + 1, high), 0.05, CREAM, thin);
      bar(part, 'metal', at(corner, low), at(corner + 1, high), 0.032, CREAM, thin);
      if (detail < 2) bar(part, 'metal', at(corner + 1, low), at(corner, high), 0.032, CREAM, thin);
    }
  }
  // A lamp hangs in every other storey, and stairs wind up the middle.
  part.add('metal', new CylinderGeometry(0.07, 0.07, top, pick(detail, 12, 7, 5)), {
    at: [0, top / 2, 0],
    colour: NAVY,
  });
  if (detail < 2) {
    const treads = pick(detail, 58, 30, 0);
    for (let tread = 0; tread < treads; tread++) {
      const y = 0.2 + ((tread + 0.5) / treads) * (top - 0.4);
      const angle = (tread / treads) * Math.PI * 2 * 5;
      part.box(
        'metal',
        [0.5, 0.035, 0.24],
        {
          at: [Math.cos(angle) * 0.3, y, -Math.sin(angle) * 0.3],
          turn: [0, angle, 0],
          colour: '#53697d',
        },
        9,
      );
    }
    part.add(
      'metal',
      tube(
        Array.from({ length: pick(detail, 120, 60, 1) + 1 }, (_, index) => {
          const share = index / pick(detail, 120, 60, 1);
          const angle = share * Math.PI * 2 * 5;
          return [
            Math.cos(angle) * 0.54,
            0.9 + share * (top - 1.2),
            -Math.sin(angle) * 0.54,
          ] as Point;
        }),
        0.018,
        2,
      ),
      { colour: GOLD },
    );
  }
  for (let level = 1; level < 6; level++) {
    for (let corner = 0; corner < 4; corner++) {
      const [x, y, z] = at(corner, level * 1.95);
      bulb(part, [x * 1.12, y, z * 1.12], 0.1, detail);
    }
  }
  // The gallery: a wide floor, glass all round and a roof with a lamp room.
  const sides = pick(detail, 48, 26, 14);
  part.add(
    'gloss',
    lathe(
      [
        [0.5, top - 1.0],
        [0.95, top - 0.75],
        [1.45, top - 0.3],
        [2.05, top - 0.1],
        [2.1, top],
        [2.1, top + 0.1],
        [2.0, top + 0.14],
        [0, top + 0.14],
      ],
      sides,
    ),
    { colour: CREAM },
  );
  part.add('gold', new TorusGeometry(2.1, 0.05, 5, sides), {
    at: [0, top + 0.02, 0],
    turn: LYING,
    colour: GOLD,
  });
  part.add('bulb', new CylinderGeometry(1.32, 1.32, 1.5, 16), {
    at: [0, top + 0.95, 0],
    colour: '#ffdc93',
  });
  part.add('gloss', new CylinderGeometry(1.4, 1.4, 0.45, 16), {
    at: [0, top + 0.36, 0],
    colour: NAVY,
  });
  for (let post = 0; post < 16; post++) {
    const angle = (post / 16) * Math.PI * 2;
    const [x, , z] = polar(angle, 1.36, 0);
    bar(part, 'gloss', [x, top + 0.14, z], [x, top + 1.75, z], 0.05, NAVY, detail === 0 ? 1 : 2);
    if (detail === 2 && post % 2) continue;
    const [ax, , az] = polar(angle, 2.0, 0);
    bar(part, 'metal', [ax, top + 0.1, az], [ax, top + 0.85, az], 0.025, PAINT.white, 2);
    bulb(part, polar(angle, 2.16, top - 0.08), 0.07, detail);
  }
  for (const y of [0.5, 0.86]) {
    part.add('metal', new TorusGeometry(2.0, 0.03, pick(detail, 5, 4, 3), sides), {
      at: [0, top + y, 0],
      turn: LYING,
      colour: PAINT.white,
    });
  }
  part.add('gloss', new CylinderGeometry(1.62, 1.55, 0.18, sides), {
    at: [0, top + 1.8, 0],
    colour: CREAM,
  });
  dome(
    part,
    [0, top + 1.88, 0],
    1.5,
    1.35,
    { colours: [RED, '#c9543f'], ribs: 16, spike: 0.01 },
    detail,
  );
  part.add('gold', new CylinderGeometry(0.5, 0.58, 0.16, pick(detail, 24, 13, 8)), {
    at: [0, top + 3.2, 0],
    colour: GOLD,
  });
  part.add('bulb', new CylinderGeometry(0.34, 0.34, 0.8, pick(detail, 20, 12, 8)), {
    at: [0, top + 3.65, 0],
    colour: '#fff0c0',
  });
  for (let post = 0; post < 8; post++) {
    const [x, , z] = polar((post / 8) * Math.PI * 2, 0.45, 0);
    bar(part, 'gloss', [x, top + 3.2, z], [x, top + 4.1, z], 0.03, NAVY, 2);
  }
  part.add('gloss', new CylinderGeometry(0.08, 0.6, 0.45, pick(detail, 24, 13, 8)), {
    at: [0, top + 4.28, 0],
    colour: RED,
  });
  bar(part, 'metal', [0, top + 4.4, 0], [0, top + 5.9, 0], 0.045, PAINT.iron, detail);
  // A little gold airship turns on top to show the wind.
  part.join(envelope(2), { at: [0, top + 6.1, 0], turn: [0, -0.9, 0], size: 0.17 });
  return part;
}

/** The world on a stand, with an airship on its way round it. */
function globe(detail: Detail): Part {
  const part = new Part();
  const radius = 1.25;
  part.add(
    'gloss',
    new SphereGeometry(radius, pick(detail, 48, 26, 14), pick(detail, 32, 18, 10)),
    { colour: '#2f7f9f' },
  );
  const land = ball([0, 0, 0], radius + 0.055);
  part.add(
    'matte',
    sculpt(
      (x, y, z) =>
        Math.max(
          land(x, y, z),
          0.32 *
            (Math.sin(x * 2.3 + 1.1) +
              Math.sin(y * 2.7 + z * 1.4) +
              Math.cos(z * 2.5 - x * 1.7) -
              0.15),
          radius - 0.12 - Math.hypot(x, y, z),
        ),
      [-1.4, -1.4, -1.4],
      [1.4, 1.4, 1.4],
      pick(detail, 0.075, 0.12, 0.34),
      (_x, y) => (Math.abs(y) > 1.02 ? '#f4f6f4' : '#7fae58'),
    ),
  );
  part.add(
    'gold',
    new TorusGeometry(radius + 0.22, 0.05, pick(detail, 8, 5, 3), pick(detail, 64, 32, 16)),
    { colour: GOLD, turn: [0, 0.3, 0] },
  );
  for (const way of [-1, 1]) {
    part.add('gold', new SphereGeometry(0.1, pick(detail, 12, 8, 5), 6), {
      at: [0, way * (radius + 0.12), 0],
      colour: GOLD,
    });
  }
  const own = new Part();
  own.join(envelope(detail === 0 ? 1 : 2), { size: 0.13 });
  own.add('wood', soft([0.12, 0.1, 0.36], 0.03, detail), { at: [0, -0.29, 0], colour: '#8a5530' });
  bar(own, 'metal', [0, 0, 0], [0, -0.3, 0], 0.03, GOLD, 2);
  part.join(own, { at: [0.35, 0.62, 1.72], turn: [0.0, 1.4, 0.15] });
  bar(part, 'metal', [0.3, 0.45, 1.1], [0.35, 0.5, 1.68], 0.02, GOLD, 2);
  return part;
}

function trunk(
  part: Part,
  [x, y, z]: Point,
  [wide, high, deep]: Point,
  colour: string,
  turn: number,
  detail: Detail,
): void {
  const own = new Part();
  own.add('cloth', soft([wide, high, deep], 0.05, detail), { at: [0, high / 2, 0], colour });
  for (const dx of [-0.3, 0.3]) {
    own.add('wood', soft([0.07, high + 0.025, deep + 0.025], 0.02, detail), {
      at: [dx * wide, high / 2, 0],
      colour: '#d9a860',
    });
  }
  if (detail < 2)
    own.add('gold', soft([0.12, 0.09, 0.03], 0.01, 1), {
      at: [0, high * 0.68, deep / 2 + 0.01],
      colour: GOLD,
    });
  part.join(own, { at: [x, y, z], turn: [0, turn, 0] });
}

function site(detail: Detail): Part {
  const part = new Part();
  part.add('matte', rounded([20.7, 0.1, 17.7], 0.04, detail), {
    at: [0, 0.02, 0],
    colour: '#8aab68',
  });
  platform(
    part,
    {
      left: -8.2,
      right: 8.2,
      near: NEAR,
      far: 3.7,
      top: DECK,
      front: 6.6,
      ways: [WAY_IN, WAY_OUT],
    },
    detail,
  );
  part.join(mast(detail), { at: [TOWER.x, 0, TOWER.z] });
  // The name is bolted to the front of the mast, over the airship.
  const front = TOWER.z + 1.12;
  sign(
    part,
    'AIRSHIP LINE',
    { at: [0, 9.0, front], wide: 6.0, high: 1.0, board: NAVY, size: 0.58, both: true },
    detail,
  );
  for (const y of [8.7, 9.3]) {
    for (const x of [-0.6, 0.6])
      bar(part, 'metal', [x, y, TOWER.z + 0.6], [x, y, front - 0.05], 0.05, PAINT.iron, detail);
  }
  clockFace(part, [0, TOWER.gallery + 0.33, TOWER.z + 2.14], 0.42, 10.15, detail);
  // Ropes with pennants run down from the gallery to two short masts.
  for (const side of [-1, 1]) {
    const foot: Point = [side * 9.4, 4.4, -6.6];
    bar(part, 'gloss', [foot[0], 0, foot[2]], foot, 0.09, CREAM, detail);
    finial(part, foot, 0.18, detail);
    const from: Point = [side * 1.95, TOWER.gallery, TOWER.z];
    const place = (share: number): Point => [
      from[0] + (foot[0] - from[0]) * share,
      from[1] + (foot[1] - from[1]) * share - 3.2 * share * (1 - share),
      from[2] + (foot[2] - from[2]) * share,
    ];
    part.add(
      'cloth',
      tube(
        Array.from({ length: 11 }, (_, index) => place(index / 10)),
        0.018,
        2,
      ),
      { colour: '#e6d4ad' },
    );
    if (detail === 2) continue;
    for (let pennant = 1; pennant < 13; pennant++) {
      const [x, y, z] = place(pennant / 13);
      part.add(
        'cloth',
        cutout(
          smooth([
            [-0.2, 0],
            [0.2, 0],
            [0, -0.5],
          ]),
          0.02,
          1,
        ),
        { at: [x, y - 0.01, z], colour: [RED, CREAM, GOLD][pennant % 3] ?? RED },
      );
    }
  }
  // The ticket kiosk at the back of the platform is round, like the gallery.
  const kiosk: Point = [-2.7, DECK, 2.55];
  part.add('gloss', new CylinderGeometry(0.85, 0.9, 1.0, pick(detail, 32, 18, 10)), {
    at: [kiosk[0], DECK + 0.5, kiosk[2]],
    colour: NAVY,
  });
  part.add('bulb', new CylinderGeometry(0.74, 0.74, 0.95, pick(detail, 32, 18, 10)), {
    at: [kiosk[0], DECK + 1.45, kiosk[2]],
    colour: '#ffdc93',
  });
  part.add('wood', new CylinderGeometry(1.0, 1.0, 0.07, pick(detail, 32, 18, 10)), {
    at: [kiosk[0], DECK + 1.02, kiosk[2]],
    colour: '#a9703f',
  });
  for (let post = 0; post < 8; post++) {
    const [x, , z] = polar((post / 8) * Math.PI * 2, 0.78, 0);
    bar(
      part,
      'gloss',
      [kiosk[0] + x, DECK + 1, kiosk[2] + z],
      [kiosk[0] + x, DECK + 2, kiosk[2] + z],
      0.04,
      CREAM,
      detail === 0 ? 1 : 2,
    );
  }
  dome(
    part,
    [kiosk[0], DECK + 1.95, kiosk[2]],
    1.05,
    0.7,
    { colours: [RED, CREAM], ribs: 12, spike: 0.2 },
    detail,
  );
  // Luggage from all over the world.
  for (const [at, size, colour, turn] of [
    [[2.0, 0, 2.7], [1.0, 0.55, 0.6], '#7a4a2a', 0.1],
    [[2.1, 0.55, 2.68], [0.8, 0.4, 0.5], '#2f6f6a', -0.12],
    [[2.05, 0.95, 2.7], [0.55, 0.26, 0.4], RED, 0.3],
    [[3.05, 0, 2.6], [0.8, 0.62, 0.55], NAVY, -0.2],
    [[3.0, 0.62, 2.62], [0.6, 0.3, 0.42], '#c9984f', 0.15],
  ] as [Point, Point, string, number][]) {
    trunk(part, [at[0], DECK + at[1], at[2]], size, colour, turn, detail);
  }
  seat(
    part,
    { at: [0, DECK + 0.5, 3.0], width: 1.8, back: 0.55, colour: '#a9764a', legs: 0.45 },
    detail,
  );
  for (const x of [-7.6, -4.3, 4.3, 7.6])
    lamp(part, [x, DECK, 3.3], 2.2, detail, { colour: NAVY, globes: 1 });
  // The world, in a round bed of flowers.
  const world: Point = [0, 0, 6.2];
  part.add(
    'matte',
    lathe(
      [
        [1.95, 0.05],
        [1.95, 0.42],
        [1.7, 0.42],
        [1.7, 0.3],
        [0, 0.34],
      ],
      pick(detail, 48, 26, 14),
    ),
    { at: world, colour: '#d8d0bf' },
  );
  part.add(
    'gloss',
    turned(
      [
        [0.75, 0.3],
        [0.55, 0.45],
        [0.24, 0.7],
        [0.2, 0.95],
        [0.36, 1.12],
        [0, 1.16],
      ],
      detail,
      32,
    ),
    { at: world, colour: NAVY },
  );
  part.join(globe(detail), { at: [world[0], 2.5, world[2]], turn: [0, 0, -0.38] });
  for (let bloom = 0; bloom < 11; bloom++) {
    const [x, , z] = polar((bloom / 11) * Math.PI * 2, 1.3, 0);
    posy(
      part,
      [world[0] + x, 0.3, world[2] + z],
      0.3,
      detail,
      [RED, '#f2b632', PAINT.white][bloom % 3],
    );
  }
  // A shed for ropes and gas under one end of the platform, and trees round the field.
  const shed = { x: -7.6, z: -6.4 } as const;
  part.box(
    'matte',
    [2.6, 2.3, 2.6],
    { at: [shed.x, 1.15, shed.z], colour: CREAM },
    detail === 2 ? 99 : 1.3,
  );
  pane(
    part,
    { at: [shed.x, 1.35, shed.z + 1.33], wide: 1.1, high: 1.1, bars: [2, 2], frame: NAVY },
    detail,
  );
  const arch = pick(detail, 16, 9, 5);
  for (let rib = 0; rib < arch; rib++) {
    const [a, b] = [rib / arch, (rib + 1) / arch].map((share): Point => {
      const angle = share * Math.PI;
      return [shed.x - Math.cos(angle) * 1.5, 2.25 + Math.sin(angle) * 1.0, shed.z];
    }) as [Point, Point];
    part.add(
      'metal',
      soft([Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.03, 0.09, 3.1], 0.03, detail),
      {
        at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, shed.z],
        turn: [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])],
        colour: rib % 2 ? '#a9b6bf' : '#93a2ad',
      },
    );
  }
  part.add(
    'gloss',
    new CylinderGeometry(1.42, 1.42, 2.5, pick(detail, 32, 18, 10), 1, false, 0, Math.PI),
    {
      at: [shed.x, 2.25, shed.z],
      turn: [Math.PI / 2, Math.PI / 2, 0],
      size: [0.66, 1, 1],
      colour: RED,
    },
  );
  for (const [dx, colour] of [
    [2.1, '#c9543f'],
    [2.7, '#2f6f6a'],
    [3.3, '#c9984f'],
  ] as const) {
    part.add('gloss', new CylinderGeometry(0.24, 0.24, 1.5, pick(detail, 20, 11, 7)), {
      at: [shed.x + dx, 0.8, shed.z - 0.4],
      colour,
    });
    part.add('gloss', new SphereGeometry(0.24, pick(detail, 20, 11, 7), 7), {
      at: [shed.x + dx, 1.55, shed.z - 0.4],
      colour,
    });
    part.add('gold', new CylinderGeometry(0.06, 0.06, 0.25, 8), {
      at: [shed.x + dx, 1.86, shed.z - 0.4],
      colour: GOLD,
    });
  }
  beam(
    part,
    [shed.x + 1.7, 1.1, shed.z - 0.66],
    [shed.x + 3.7, 1.1, shed.z - 0.66],
    0.1,
    '#6b4527',
  );
  shadeTree(part, [8.0, 0, -6.6], 4.6, detail);
  shadeTree(part, [9.0, 0, 6.6], 4.2, detail);
  shadeTree(part, [-9.0, 0, 6.6], 4.0, detail);
  frontage(part, 10.35, [6.9, 8.85], [WAY_IN, WAY_OUT], detail);
  return part;
}

export default {
  build: (detail) => ({
    static: site(detail),
    airship: airship(detail),
    propeller: propeller(0.5, 4, { blade: '#a9703f', tip: GOLD, hub: PAINT.iron }, detail),
  }),
  shading: 0.55,
  isApart: true,
} satisfies ModelSource;
