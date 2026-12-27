import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import cars from '../../../src/simulation/content/rides/vintage-cars.json' with { type: 'json' };
import { cutout, polygon, soft } from '../kit/buildings.ts';
import {
  PAINT,
  bar,
  barrel,
  beam,
  bulb,
  flag,
  lantern,
  rounded,
  sheet,
  tube,
} from '../kit/fairground.ts';
import { tree } from '../kit/landscape.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';
import {
  LYING,
  bricked,
  bunting,
  clockFace,
  frontage,
  hem,
  lamp,
  oblong,
  pane,
  paving,
  posy,
  roadWheel,
  seat,
  sign,
} from '../kit/waterways-rides.ts';
import type { Point } from '../kit/waterways-rides.ts';

const [WAY_IN, WAY_OUT] = [-6, 6];
/** The road runs along X. */
const ROAD_Z = -1.5;
const EDGE = ROAD_Z + cars.motion.track.halfWidth;
const KERB = 0.24;
const BRASS = '#dca83f';

interface Paint {
  readonly body: string;
  readonly wing: string;
  readonly line: string;
  readonly hide: string;
}
const MAROON: Paint = { body: '#8a2f39', wing: '#2b1b1f', line: '#f0cf86', hide: '#a5683a' };
const GREEN: Paint = { body: '#2f6b4f', wing: '#17291f', line: '#f0cf86', hide: '#7a3f2a' };

/** An open tourer with a brass nose. The road is at 0, and it drives along -Z. */
function tourer({ body, wing, line, hide }: Paint, detail: Detail): Part {
  const part = new Part();
  const each = pick(detail, 6, 4, 2);
  // The tub that everyone sits in, with rolled edges.
  const tub = oblong([0.6, 0.98], 0.24, each).map(([x, z]) => [x, z + 0.44] as const);
  part.add(
    'gloss',
    hem(tub, [
      [-0.05, 1.12],
      [0, 1.16],
      [0.045, 1.12],
      [0.034, 1.0],
      [0.033, 0.99],
      [0.032, 0.965],
      [0.031, 0.955],
      [0.02, 0.62],
      [-0.03, 0.42],
      [-0.55, 0.4],
    ]),
    { colour: (_, y) => (y > 0.96 && y < 0.995 ? line : body) },
  );
  part.add(
    'gloss',
    hem(tub, [
      [-0.05, 0.44],
      [-0.05, 1.12],
    ]),
    { colour: hide },
  );
  part.box('wood', [1.1, 0.05, 1.86], { at: [0, 0.43, 0.44], colour: '#6b4527' });
  // The bonnet narrows towards a tall brass radiator.
  const bonnet = (u: number, v: number): Point => {
    const angle = (u - 0.5) * Math.PI;
    const half = 0.36 + 0.2 * v;
    const curve = (value: number) => Math.sign(value) * Math.abs(value) ** 0.62;
    return [
      curve(Math.sin(angle)) * half,
      0.5 + curve(Math.cos(angle)) * (0.42 + 0.16 * v),
      -1.36 + v * 0.86,
    ];
  };
  part.add('gloss', sheet(pick(detail, 16, 10, 5), pick(detail, 6, 3, 1), bonnet, true), {
    colour: body,
  });
  part.add('gloss', rounded([0.72, 0.16, 0.9], 0.04, detail), {
    at: [0, 0.46, -0.92],
    colour: wing,
  });
  if (detail < 2) {
    // Vents, and a brass hinge along the top.
    for (const side of [-1, 1]) {
      for (let vent = 0; vent < 6; vent++) {
        part.box('gloss', [0.02, 0.2, 0.03], {
          at: [side * (0.405 + vent * 0.021), 0.72, -1.2 + vent * 0.1],
          colour: wing,
        });
      }
    }
    bar(part, 'gold', [0, 0.93, -1.34], [0, 1.09, -0.52], 0.014, BRASS, 1);
  }
  part.add('gold', rounded([0.74, 0.6, 0.12], 0.055, detail), {
    at: [0, 0.7, -1.42],
    colour: BRASS,
  });
  part.add('matte', soft([0.58, 0.44, 0.13], 0.03, detail), {
    at: [0, 0.68, -1.425],
    colour: '#2b2f36',
  });
  for (let slat = 0; slat < pick(detail, 9, 5, 0); slat++) {
    part.box('gold', [0.012, 0.44, 0.015], {
      at: [-0.24 + (slat / pick(detail, 8, 4, 1)) * 0.48, 0.68, -1.495],
      colour: BRASS,
    });
  }
  part.add('gold', new SphereGeometry(0.065, pick(detail, 12, 8, 5), pick(detail, 8, 6, 4)), {
    at: [0, 1.06, -1.42],
    colour: BRASS,
  });
  // The screen folds, on two brass stays.
  part.add('gloss', rounded([1.2, 0.14, 0.12], 0.05, detail), {
    at: [0, 1.08, -0.52],
    colour: body,
  });
  part.add('glass', soft([1.06, 0.24, 0.02], 0.008, detail), {
    at: [0, 1.28, -0.48],
    turn: [0.16, 0, 0],
    colour: '#dcecf0',
  });
  for (const side of [-1, 1]) {
    bar(part, 'gold', [side * 0.54, 1.12, -0.52], [side * 0.54, 1.42, -0.45], 0.018, BRASS, detail);
    bar(part, 'gold', [side * 0.54, 1.38, -0.455], [side * 0.58, 1.12, -0.2], 0.012, BRASS, detail);
    // Headlamps like drums, with a glowing face.
    part.add('gold', new CylinderGeometry(0.15, 0.1, 0.2, pick(detail, 20, 12, 7)), {
      at: [side * 0.45, 0.92, -1.42],
      turn: [-Math.PI / 2, 0, 0],
      colour: BRASS,
    });
    part.add('bulb', new CylinderGeometry(0.125, 0.125, 0.03, pick(detail, 20, 12, 7)), {
      at: [side * 0.45, 0.92, -1.525],
      turn: LYING,
      colour: PAINT.bulb,
    });
    // One long wing sweeps over both wheels, and makes the step between them.
    const path: Point[] = [
      [side * 0.7, 0.34, -1.4],
      [side * 0.7, 0.68, -1.27],
      [side * 0.7, 0.8, -0.95],
      [side * 0.7, 0.68, -0.6],
      [side * 0.7, 0.3, -0.3],
      [side * 0.7, 0.25, 0.1],
      [side * 0.7, 0.34, 0.42],
      [side * 0.7, 0.72, 0.62],
      [side * 0.7, 0.81, 0.92],
      [side * 0.7, 0.66, 1.27],
      [side * 0.7, 0.42, 1.4],
    ];
    const steps = pick(detail, 4, 2, 1) * (path.length - 1);
    const place = (v: number): Point => {
      const at = v * (path.length - 1);
      const index = Math.min(path.length - 2, Math.floor(at));
      const share = at - index;
      const [a, b] = [path[index], path[index + 1]] as [Point, Point];
      const ease = share * share * (3 - 2 * share) * 0.35 + share * 0.65;
      return [a[0], a[1] + (b[1] - a[1]) * ease, a[2] + (b[2] - a[2]) * share];
    };
    for (const flip of [false, true]) {
      part.add(
        'gloss',
        sheet(
          2,
          steps,
          (u, v) => {
            const [x, y, z] = place(v);
            return [x + (u - 0.5) * 0.25, y + 0.03 * Math.sin(u * Math.PI) - (flip ? 0.018 : 0), z];
          },
          flip,
        ),
        { colour: wing },
      );
    }
    part.add('wood', soft([0.2, 0.03, 0.44], 0.01, detail), {
      at: [side * 0.71, 0.29, 0.02],
      colour: '#b98550',
    });
    // Doors with a brass handle.
    if (detail === 2) continue;
    for (const z of [0.0, 0.86]) {
      part.add('gloss', soft([0.02, 0.44, 0.52], 0.008, detail), {
        at: [side * 0.626, 0.76, z],
        colour: body,
      });
      bar(
        part,
        'gold',
        [side * 0.65, 0.9, z + 0.16],
        [side * 0.65, 0.9, z + 0.24],
        0.014,
        BRASS,
        1,
      );
    }
  }
  for (const { y, z } of cars.motion.seats.filter((place) => place.x < 0)) {
    seat(
      part,
      { at: [0, y, z], width: 1.06, back: 0.46, colour: hide, trim: BRASS, legs: 0.36 },
      detail,
    );
  }
  // The steering wheel, and a horn with a red rubber bulb.
  part.add('wood', new TorusGeometry(0.17, 0.02, pick(detail, 8, 5, 3), pick(detail, 24, 14, 8)), {
    at: [0.31, 1.2, -0.32],
    turn: [-0.6, 0, 0],
    colour: '#6b4527',
  });
  bar(part, 'gold', [0.31, 1.2, -0.32], [0.31, 0.95, -0.52], 0.02, BRASS, detail);
  part.add(
    'gold',
    tube(
      [
        [-0.7, 1.12, -0.12],
        [-0.72, 1.16, -0.32],
        [-0.72, 1.26, -0.42],
        [-0.72, 1.32, -0.3],
        [-0.72, 1.24, -0.24],
        [-0.72, 1.18, -0.5],
      ],
      0.02,
      detail === 0 ? 1 : 2,
    ),
    { colour: BRASS },
  );
  part.add('gold', new CylinderGeometry(0.03, 0.095, 0.2, pick(detail, 16, 9, 6), 1, true), {
    at: [-0.72, 1.17, -0.58],
    turn: [Math.PI / 2, 0, 0],
    colour: BRASS,
  });
  part.add('gloss', new SphereGeometry(0.07, pick(detail, 12, 8, 5), pick(detail, 9, 6, 4)), {
    at: [-0.7, 1.12, -0.05],
    size: [0.9, 0.9, 1.3],
    colour: '#c2403a',
  });
  // The hood is folded down behind, with a trunk strapped under it.
  for (const [y, z, wide] of [
    [1.24, 1.42, 1.18],
    [1.32, 1.46, 1.12],
    [1.4, 1.48, 1.04],
  ] as const) {
    part.add('cloth', rounded([wide, 0.1, 0.24], 0.045, detail), {
      at: [0, y, z],
      colour: '#e6d9b8',
    });
  }
  part.add('wood', rounded([0.84, 0.4, 0.26], 0.04, detail), { at: [0, 0.72, 1.56], colour: hide });
  for (const x of [-0.24, 0.24]) {
    part.add('gold', soft([0.05, 0.42, 0.28], 0.01, detail), {
      at: [x, 0.72, 1.56],
      colour: BRASS,
    });
  }
  return part;
}

/** A horn as big as a tree on the roof of the garage. Its mouth is towards the way in. */
function greatHorn(part: Part, [x, y, z]: Point, detail: Detail): void {
  const own = new Part();
  const sides = pick(detail, 24, 14, 7);
  const path: Point[] = [
    [1.9, 0.75, 0],
    [0.9, 0.72, 0],
    [0.1, 0.85, 0.05],
    [-0.35, 1.45, 0.2],
    [0.1, 1.98, 0.42],
    [0.62, 1.5, 0.56],
    [0.2, 0.95, 0.72],
    [-0.7, 1.05, 0.8],
    [-1.5, 1.24, 0.8],
    [-2.2, 1.25, 0.8],
  ];
  const wide = (share: number) =>
    0.12 + 0.05 * share + 0.68 * Math.max(0, (share - 0.72) / 0.28) ** 2.4;
  own.add('gold', sweep({ path, rows: pick(detail, 64, 34, 15), sides, radius: wide }), {
    colour: BRASS,
  });
  own.add('gold', new TorusGeometry(0.85, 0.055, pick(detail, 8, 5, 3), sides), {
    at: [-2.2, 1.25, 0.8],
    turn: [0, Math.PI / 2, 0],
    colour: '#f0c868',
  });
  own.add('matte', new CylinderGeometry(0.8, 0.8, 0.02, sides), {
    at: [-2.08, 1.25, 0.8],
    turn: [0, 0, Math.PI / 2],
    colour: '#5a3f1a',
  });
  own.add('gloss', new SphereGeometry(0.66, sides, pick(detail, 16, 9, 5)), {
    at: [2.6, 0.76, 0],
    size: [1.35, 0.95, 0.95],
    colour: '#c2403a',
  });
  own.add('gold', new CylinderGeometry(0.24, 0.24, 0.24, sides), {
    at: [1.78, 0.75, 0],
    turn: [0, 0, Math.PI / 2],
    colour: '#f0c868',
  });
  for (const dx of [0.6, 2.5]) {
    part.add('metal', soft([0.2, 0.6, 0.5], 0.04, detail), {
      at: [x + dx, y + 0.2, z],
      colour: PAINT.iron,
    });
  }
  part.join(own, { at: [x, y, z] });
}

/** A petrol pump with a glass globe on top, a dial and a hose. */
function pump(part: Part, [x, y, z]: Point, colour: string, detail: Detail): void {
  part.add('gloss', rounded([0.62, 0.22, 0.5], 0.05, detail), {
    at: [x, y + 0.11, z],
    colour: PAINT.cream,
  });
  part.add('gloss', rounded([0.5, 1.5, 0.4], 0.1, detail), { at: [x, y + 0.95, z], colour });
  part.add('gloss', rounded([0.56, 0.14, 0.46], 0.05, detail), {
    at: [x, y + 1.72, z],
    colour: PAINT.cream,
  });
  part.add('glass', new CylinderGeometry(0.17, 0.17, 0.46, pick(detail, 18, 10, 6)), {
    at: [x, y + 2.0, z],
    colour: '#f3d48a',
  });
  part.add('gold', new CylinderGeometry(0.2, 0.2, 0.06, pick(detail, 18, 10, 6)), {
    at: [x, y + 2.25, z],
    colour: BRASS,
  });
  part.add('bulb', new SphereGeometry(0.25, pick(detail, 18, 10, 6), pick(detail, 13, 7, 4)), {
    at: [x, y + 2.5, z],
    colour: '#fff1c9',
  });
  for (const side of [-1, 1]) {
    clockFace(
      part,
      [x, y + 1.3, z + side * 0.2],
      0.15,
      3.3,
      detail === 0 ? 1 : 2,
      side > 0 ? 0 : Math.PI,
    );
  }
  part.add(
    'matte',
    tube(
      [
        [x + 0.25, y + 1.35, z],
        [x + 0.48, y + 1.0, z + 0.05],
        [x + 0.44, y + 0.45, z + 0.08],
        [x + 0.34, y + 0.7, z + 0.1],
        [x + 0.31, y + 1.0, z + 0.05],
      ],
      0.032,
      detail,
    ),
    { colour: '#23262a' },
  );
  bar(
    part,
    'gold',
    [x + 0.31, y + 0.95, z + 0.05],
    [x + 0.31, y + 1.2, z + 0.02],
    0.045,
    BRASS,
    detail,
  );
}

/** The motor garage: two open bays, with a car in one of them, and the great horn on top. */
function garage(part: Part, detail: Detail): void {
  const [left, right, front, back] = [-6.4, 6.4, -3.35, -5.8];
  const eave = 3.7;
  const brick = '#b0604a';
  const trim = '#efe0bd';
  // Three brick pieces leave two openings between them.
  for (const [a, b] of [
    [left, -4.4],
    [-1.5, 1.5],
    [4.4, right],
  ] as const) {
    bricked(part, { left: a, right: b, front, back, low: 0.08, high: eave, brick, trim }, detail);
  }
  part.box(
    'matte',
    [right - left, eave, 0.16],
    { at: [0, eave / 2, back + 0.12], colour: '#8d4b3a' },
    detail === 2 ? 99 : 1.5,
  );
  part.add('gloss', soft([right - left + 0.4, 0.3, front - back + 0.4], 0.05, detail), {
    at: [0, eave + 0.1, (front + back) / 2],
    colour: trim,
  });
  part.add('gloss', soft([right - left - 0.2, 0.7, front - back - 0.3], 0.05, detail), {
    at: [0, eave + 0.55, (front + back) / 2],
    colour: brick,
  });
  part.add('gloss', soft([right - left + 0.05, 0.14, front - back - 0.05], 0.04, detail), {
    at: [0, eave + 0.94, (front + back) / 2],
    colour: trim,
  });
  for (const [x, shade] of [
    [-2.95, GREEN],
    [2.95, undefined],
  ] as const) {
    // A steel lintel, a lamp, and doors that are folded back.
    part.add('gloss', soft([3.0, 0.34, 0.2], 0.04, detail), {
      at: [x, 3.15, front + 0.05],
      colour: '#2f4f5a',
    });
    part.box('gloss', [2.94, 0.4, 0.12], { at: [x, 3.5, front], colour: brick });
    for (const side of [-1, 1]) {
      for (let fold = 0; fold < 2; fold++) {
        part.add('wood', soft([0.07, 2.85, 0.5], 0.02, detail), {
          at: [x + side * (1.42 - fold * 0.1), 1.5, front + 0.28],
          turn: [0, side * (0.16 + fold * 0.12), 0],
          colour: '#2f6b57',
        });
      }
    }
    bulb(part, [x, 2.85, front - 0.4], 0.14, detail);
    part.box('matte', [2.9, 0.05, 2.3], { at: [x, 0.12, (front + back) / 2], colour: '#8f8a80' });
    if (shade) {
      const own = tourer(shade, detail === 0 ? 1 : 2);
      const look = { radius: 0.36, width: 0.13, spokes: 12, rim: '#efe0bd', hub: BRASS };
      for (const wx of [-0.66, 0.66]) {
        for (const wz of [-0.92, 0.9]) {
          own.join(roadWheel(look, detail === 0 ? 1 : 2), { at: [wx, 0.36, wz] });
        }
      }
      part.join(own, { at: [x, 0.15, -4.75], turn: [0, Math.PI / 2, 0], size: 0.82 });
    } else {
      // The workbench, with tins, a vice and a rack of tyres over it.
      part.add('wood', soft([2.2, 0.12, 0.6], 0.03, detail), {
        at: [x, 1.0, back + 0.55],
        colour: '#a9764a',
      });
      for (const dx of [-0.95, 0.95])
        beam(part, [x + dx, 0.1, back + 0.55], [x + dx, 0.98, back + 0.55], 0.12, '#6b4527');
      for (let tin = 0; tin < 6; tin++) {
        part.add('gloss', new CylinderGeometry(0.1, 0.1, 0.24, pick(detail, 14, 8, 5)), {
          at: [x - 0.8 + tin * 0.27, 1.18, back + 0.5 + (tin % 2) * 0.12],
          colour: [PAINT.red, PAINT.yellow, '#2f8fb8'][tin % 3] ?? PAINT.red,
        });
      }
      for (let tyre = 0; tyre < 3; tyre++) {
        part.add(
          'matte',
          new TorusGeometry(0.34, 0.09, pick(detail, 9, 6, 4), pick(detail, 26, 14, 8)),
          {
            at: [x - 0.8 + tyre * 0.8, 2.1, back + 0.32],
            colour: '#2a2826',
          },
        );
      }
    }
  }
  // Windows in the brick, with flowers under them.
  for (const x of [-5.4, 5.4]) {
    pane(
      part,
      { at: [x, 2.0, front + 0.03], wide: 0.95, high: 1.3, arch: true, bars: [1, 2], frame: trim },
      detail,
    );
    part.add('wood', soft([1.15, 0.2, 0.28], 0.03, detail), {
      at: [x, 1.1, front + 0.18],
      colour: '#6b4527',
    });
    for (const dx of [-0.35, 0, 0.35])
      posy(part, [x + dx, 1.15, front + 0.2], 0.17, detail, PAINT.red);
  }
  // An office door between the bays, under a clock.
  part.add('gloss', soft([1.05, 2.1, 0.12], 0.03, detail), {
    at: [0, 1.15, front + 0.03],
    colour: trim,
  });
  part.add('gloss', soft([0.85, 1.95, 0.14], 0.03, detail), {
    at: [0, 1.08, front + 0.04],
    colour: '#2f6b57',
  });
  part.add('bulb', soft([0.6, 0.7, 0.15], 0.02, detail), {
    at: [0, 1.6, front + 0.045],
    colour: '#ffcf7d',
  });
  part.add('gold', new SphereGeometry(0.05, 8, 6), {
    at: [0.3, 1.05, front + 0.14],
    colour: BRASS,
  });
  clockFace(part, [0, 2.85, front + 0.12], 0.42, 10.15, detail);
  sign(
    part,
    'VINTAGE CARS',
    { at: [0, eave + 0.58, front + 0.12], wide: 7.6, high: 0.92, board: '#7a2f38', size: 0.52 },
    detail,
  );
  greatHorn(part, [-0.2, eave + 0.98, -4.7], detail);
  for (const x of [-6.1, 6.1])
    flag(part, [x, eave + 1, -4.6], 1.5, x < 0 ? '#7a2f38' : '#2f6b57', detail);
}

function site(detail: Detail): Part {
  const part = new Part();
  part.add('matte', rounded([20.7, 0.1, 11.7], 0.04, detail), {
    at: [0, 0.02, 0],
    colour: '#7da050',
  });
  paving(part, [-6.9, 6.9], [-5.9, -2.95], 0.12, 0.8, ['#c9bfa8', '#b9ae96'], detail);
  paving(part, [-8.2, 8.2], [EDGE + 0.04, 4.3], KERB, 0.75, ['#d9cdb2', '#cabd9f'], detail);
  // Steps are not needed here: the pavement slopes down to the way in and the way out.
  for (const x of [WAY_IN, WAY_OUT]) {
    part.add('matte', soft([1.9, 0.16, 1.7], 0.04, detail), {
      at: [x, 0.09, 5.05],
      turn: [0.08, 0, 0],
      colour: '#cabd9f',
    });
  }
  garage(part, detail);
  // A long striped awning on iron posts keeps the pavement dry.
  const [low, high] = [2.55, 2.95];
  const stripes = 18;
  for (let stripe = 0; stripe < stripes; stripe++) {
    const colour = stripe % 2 ? '#fbf3df' : '#7a2f38';
    const cloth =
      (drop: number) =>
      (u: number, v: number): Point => [
        -4.2 + ((stripe + u) / stripes) * 8.4,
        high - (high - low) * v - Math.sin(v * Math.PI) * 0.07 - drop,
        2.0 + v * 1.55,
      ];
    part.add('cloth', sheet(1, pick(detail, 6, 3, 1), cloth(0)), { colour });
    part.add('cloth', sheet(1, pick(detail, 6, 3, 1), cloth(0.015), true), { colour });
    for (const flip of [false, true]) {
      part.add(
        'cloth',
        sheet(
          pick(detail, 5, 3, 1),
          1,
          (u, v) => [
            -4.2 + ((stripe + u) / stripes) * 8.4,
            low - v * (0.12 + 0.16 * Math.sin(u * Math.PI)),
            3.56 + (flip ? -0.008 : 0),
          ],
          flip,
        ),
        { colour },
      );
    }
  }
  for (const x of [-4.1, -1.4, 1.4, 4.1]) {
    for (const [z, top] of [
      [2.05, high],
      [3.5, low],
    ] as const) {
      bar(part, 'gloss', [x, KERB, z], [x, top, z], 0.055, '#2f4f5a', detail);
      part.add('gloss', new CylinderGeometry(0.1, 0.13, 0.3, pick(detail, 14, 8, 5)), {
        at: [x, KERB + 0.15, z],
        colour: '#2f4f5a',
      });
    }
    bar(part, 'gloss', [x, high - 0.03, 2.05], [x, low - 0.03, 3.5], 0.04, '#2f4f5a', detail);
  }
  // Benches made from old car seats.
  for (const x of [-2.75, 2.75]) {
    seat(
      part,
      { at: [x, KERB + 0.5, 2.9], width: 1.7, back: 0.55, colour: '#a5683a', legs: 0.42 },
      detail,
    );
  }
  pump(part, [-5.3, KERB, 1.0], '#7a2f38', detail);
  pump(part, [5.3, KERB, 1.0], '#2f6b57', detail);
  barrel(part, [7.4, KERB, 1.1], 0.62, detail);
  barrel(part, [7.55, KERB, 1.95], 0.62, detail);
  for (let tyre = 0; tyre < 4; tyre++) {
    part.add(
      'matte',
      new TorusGeometry(0.34, 0.1, pick(detail, 9, 6, 4), pick(detail, 26, 14, 8)),
      {
        at: [-7.4 + (tyre % 2) * 0.04, KERB + 0.1 + tyre * 0.2, 1.4],
        turn: LYING,
        colour: '#2a2826',
      },
    );
  }
  // A signpost with three arms.
  bar(part, 'gloss', [0, KERB, 3.9], [0, 2.7, 3.9], 0.06, PAINT.white, detail);
  for (const [y, turn, colour] of [
    [2.45, 0.35, '#7a2f38'],
    [2.12, -2.6, '#2f6b57'],
    [1.79, 0.9, '#2f4f5a'],
  ] as const) {
    const arrow = polygon([
      [0, -0.12],
      [0.85, -0.12],
      [1.05, 0],
      [0.85, 0.12],
      [0, 0.12],
    ]);
    part.add('gloss', cutout(arrow, 0.05, detail), { at: [0, y, 3.9], turn: [0, turn, 0], colour });
  }
  for (const x of [-7.8, 7.8]) {
    lamp(part, [x, KERB, 3.8], 2.7, detail, { colour: '#2f4f5a', globes: 2 });
    bunting(
      part,
      [x, KERB + 2.5, 3.8],
      [x < 0 ? -4.1 : 4.1, low, 3.5],
      0.3,
      ['#7a2f38', '#fbf3df', '#2f6b57', PAINT.yellow],
      detail,
    );
  }
  lantern(part, [-1.15, 2.4, -3.1], 0.5, detail);
  lantern(part, [1.15, 2.4, -3.1], 0.5, detail);
  for (const [x, z] of [
    [-4, 5.0],
    [-2.7, 5.1],
    [-1.3, 5.0],
    [0, 5.1],
    [1.3, 5.0],
    [2.7, 5.1],
    [4, 5.0],
    [-8.7, 5.0],
    [8.7, 5.0],
    [9.3, 3.4],
    [-9.3, 3.4],
    [-7.6, -4.4],
    [7.6, -4.4],
  ] as const) {
    posy(part, [x, 0.06, z], 0.42, detail, Math.round(x) % 2 ? '#f2b632' : '#d9536f');
  }
  tree(part, 'oak', [-8.8, 0.05, -4.6], 4.6, detail);
  tree(part, 'oak', [8.9, 0.05, -4.7], 4.2, detail);
  frontage(part, 10.35, [4.6, 5.85], [WAY_IN, WAY_OUT], detail);
  return part;
}

export default {
  build: (detail) => ({
    static: site(detail),
    'car-0': tourer(MAROON, detail),
    wheel: roadWheel({ radius: 0.36, width: 0.13, spokes: 12, rim: '#efe0bd', hub: BRASS }, detail),
  }),
  shading: 0.55,
  isApart: true,
} satisfies ModelSource;
