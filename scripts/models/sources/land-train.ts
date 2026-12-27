import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import train from '../../../src/simulation/content/rides/land-train.json' with { type: 'json' };
import { soft } from '../kit/buildings.ts';
import { PAINT, bar, beam, bulb, rounded, sheet, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { gable } from '../kit/rustic.ts';
import { ball, blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';
import {
  LYING,
  eyes,
  frontage,
  hem,
  lamp,
  oblong,
  paving,
  posy,
  roadWheel,
  seat,
  sign,
  sinew,
  turned,
} from '../kit/waterways-rides.ts';
import type { Point } from '../kit/waterways-rides.ts';

const [WAY_IN, WAY_OUT] = [-6, 6];
/** The road runs along X. */
const ROAD_Z = -3;
const EDGE = ROAD_Z + train.motion.track.halfWidth;
const KERB = 0.24;
const [COAT, TAN, RED] = ['#a35a2c', '#dba464', '#c2403a'];
const seats = train.motion.seats.filter((place) => place.car === 1 && place.x < 0);

/** A short leg with a big paw, that hides a wheel. */
const leg = (side: number, z: number) =>
  blend(
    0.09,
    egg([side * 0.72, 0.62, z], [0.2, 0.34, 0.3]),
    limb([side * 0.8, 0.5, z], [side * 0.82, 0.2, z - 0.05], 0.15, 0.13),
    egg([side * 0.82, 0.15, z - 0.14], [0.17, 0.12, 0.25]),
  );

/** The seats inside a part of the dog, whose back is open. It faces -Z, and the road is at 0. */
function carriage(detail: Detail): Part {
  const part = new Part();
  const line = oblong([0.78, 1.62], 0.5, pick(detail, 7, 5, 2));
  part.add(
    'gloss',
    hem(line, [
      [-0.12, 1.12],
      [-0.03, 1.19],
      [0.05, 1.12],
      [0.09, 0.92],
      [0.07, 0.66],
      [0.03, 0.52],
      [-0.06, 0.38],
      [-0.24, 0.3],
      [-0.76, 0.27],
    ]),
    { colour: (_, y) => (y < 0.45 ? TAN : COAT) },
  );
  part.add(
    'matte',
    hem(line, [
      [-0.12, 0.42],
      [-0.12, 1.12],
    ]),
    { colour: RED },
  );
  part.box('wood', [1.3, 0.05, 3.0], { at: [0, 0.42, 0], colour: '#6b4527' });
  // A tartan coat over its back, with a door cut in each side.
  for (const side of [-1, 1]) {
    for (const [z, wide] of [
      [-0.72, 0.8],
      [0.2, 0.8],
      [1.12, 0.66],
    ] as const) {
      part.add('cloth', soft([0.03, 0.5, wide], 0.012, detail), {
        at: [side * 0.865, 0.84, z],
        colour: '#2f5f8a',
      });
      if (detail === 2) continue;
      for (const dz of [-0.24, 0, 0.24]) {
        part.box(
          'cloth',
          [0.034, 0.5, 0.035],
          {
            at: [side * 0.866, 0.84, z + dz * (wide / 0.8)],
            colour: dz ? '#f0cf86' : RED,
          },
          9,
        );
      }
      for (const dy of [-0.13, 0.12]) {
        part.box(
          'cloth',
          [0.036, 0.035, wide],
          {
            at: [side * 0.866, 0.84 + dy, z],
            colour: dy > 0 ? '#f0cf86' : RED,
          },
          9,
        );
      }
      part.add('gold', new SphereGeometry(0.03, 8, 6), {
        at: [side * 0.89, 0.92, z + wide * 0.36],
        colour: PAINT.gold,
      });
    }
  }
  for (const { y, z } of seats) {
    seat(
      part,
      { at: [0, y, z], width: 1.28, back: 0.42, colour: '#f0cf86', trim: RED, legs: 0.36 },
      detail,
    );
  }
  return part;
}

/** Folds of cloth that join one part of the dog to the next, like the end of a sausage. */
function folds(part: Part, z: number, detail: Detail): void {
  for (let fold = 0; fold < pick(detail, 3, 3, 1); fold++) {
    part.add(
      'cloth',
      new TorusGeometry(0.42, 0.075, pick(detail, 8, 5, 3), pick(detail, 26, 14, 8)),
      {
        at: [0, 0.72, z + (fold - 1) * 0.1],
        size: [1.35, 0.9, 1],
        colour: fold % 2 ? '#8a4a24' : '#7a3f1e',
      },
    );
  }
}

/** Four thin posts and a scalloped canopy, to keep the sun off. */
function shade(part: Part, detail: Detail): void {
  for (const x of [-0.72, 0.72]) {
    for (const z of [-1.45, 1.45]) {
      bar(part, 'metal', [x, 1.1, z], [x * 0.95, 2.36, z], 0.026, PAINT.white, detail);
    }
  }
  const stripes = 9;
  for (let stripe = 0; stripe < stripes; stripe++) {
    const colour = stripe % 2 ? '#fbf3df' : RED;
    const cloth =
      (drop: number) =>
      (u: number, v: number): Point => {
        const x = u * 2 - 1;
        return [x * 0.92, 2.52 - x * x * 0.17 - drop, ((stripe + v) / stripes - 0.5) * 3.3];
      };
    part.add('cloth', sheet(pick(detail, 9, 5, 2), 1, cloth(0), true), { colour });
    part.add('cloth', sheet(pick(detail, 9, 5, 2), 1, cloth(0.02)), { colour });
    for (const side of [-1, 1]) {
      for (const flip of [false, true]) {
        part.add(
          'cloth',
          sheet(
            pick(detail, 5, 3, 1),
            1,
            (u, v) => [
              side * (0.92 + (flip ? -0.008 : 0)),
              2.35 - v * (0.08 + 0.11 * Math.sin(u * Math.PI)),
              ((stripe + u) / stripes - 0.5) * 3.3,
            ],
            flip === side > 0,
          ),
          { colour },
        );
      }
    }
  }
}

function body(kind: number, detail: Detail): Part {
  const part = carriage(detail);
  shade(part, detail);
  folds(part, -1.75, detail);
  if (kind === 1) {
    // A row of spare biscuits in a rack under each side.
    for (const side of [-1, 1])
      bone(part, [side * 0.87, 0.42, 0], [0, Math.PI / 2, 0], 0.55, detail);
  }
  return part;
}

function tail(detail: Detail): Part {
  const part = carriage(detail);
  shade(part, detail);
  folds(part, -1.75, detail);
  part.add(
    'gloss',
    sculpt(
      blend(
        0.12,
        egg([0, 0.76, 1.55], [0.74, 0.46, 0.42]),
        sinew([
          [0, 0.98, 1.72, 0.17],
          [0, 1.28, 2.02, 0.11],
          [0, 1.72, 2.06, 0.075],
          [0, 2.1, 1.88, 0.04],
        ]),
        leg(1, 1.0),
        leg(-1, 1.0),
      ),
      [-1.1, 0.02, 0.5],
      [1.1, 2.2, 2.3],
      pick(detail, 0.075, 0.12, 0.24),
      (_, y) => (y < 0.27 ? TAN : COAT),
    ),
  );
  // Biscuit-shaped lamps at the back.
  for (const side of [-1, 1]) {
    part.add('bulb', new SphereGeometry(0.075, pick(detail, 12, 8, 5), pick(detail, 9, 6, 4)), {
      at: [side * 0.42, 0.72, 1.95],
      colour: '#ff6a4a',
    });
  }
  return part;
}

function head(detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.065, 0.1, 0.2);
  part.add(
    'gloss',
    sculpt(
      blend(
        0.2,
        egg([0, 0.8, 0.5], [0.8, 0.5, 1.15]),
        egg([0, 0.86, -0.35], [0.7, 0.58, 0.7]),
        sinew([
          [0, 0.95, -0.4, 0.5],
          [0, 1.4, -0.62, 0.38],
          [0, 1.85, -0.72, 0.36],
        ]),
        egg([0, 2.06, -0.82], [0.44, 0.42, 0.5]),
        limb([0, 1.98, -1.05], [0, 1.82, -1.72], 0.29, 0.17),
        leg(1, -0.92),
        leg(-1, -0.92),
      ),
      [-1.15, 0.02, -2.05],
      [1.15, 2.6, 1.75],
      cell,
      (x, y, z) => {
        if (y < 0.27) return TAN;
        // Tan under the chin, on the chest and over the eyes.
        if (z < -1.0 && y < 1.86) return TAN;
        if (z < -0.75 && y < 1.3 && Math.abs(x) < 0.42) return TAN;
        return Math.hypot(Math.abs(x) - 0.19, y - 2.36, z + 1.16) < 0.12 ? TAN : COAT;
      },
    ),
  );
  part.add('gloss', new SphereGeometry(0.14, pick(detail, 18, 10, 6), pick(detail, 12, 7, 4)), {
    at: [0, 1.93, -1.88],
    size: [1.15, 0.85, 0.9],
    colour: '#1d1715',
  });
  eyes(part, [0.21, 2.18, -1.2], 0.1, detail);
  // The mouth, and a tongue that hangs out.
  part.add(
    'gloss',
    tube(
      [
        [-0.23, 1.86, -1.25],
        [-0.2, 1.74, -1.5],
        [-0.08, 1.7, -1.78],
        [0.08, 1.7, -1.78],
        [0.2, 1.74, -1.5],
        [0.23, 1.86, -1.25],
      ],
      0.025,
      detail,
    ),
    { colour: '#5a2a1c' },
  );
  part.add('gloss', rounded([0.17, 0.05, 0.36], 0.024, detail), {
    at: [0.05, 1.6, -1.72],
    turn: [-1.0, 0, 0],
    colour: '#ec7f8a',
  });
  // Long ears that hang and swing out a little.
  for (const side of [-1, 1]) {
    const ear = new Part();
    ear.add(
      'gloss',
      sculpt(
        blend(
          0.1,
          limb([0, 0, 0], [0.12, -0.34, 0.02], 0.09, 0.12),
          egg([0.17, -0.62, 0.04], [0.085, 0.34, 0.25]),
        ),
        [-0.2, -1.05, -0.35],
        [0.45, 0.2, 0.4],
        pick(detail, 0.055, 0.085, 0.17),
        () => '#7a3f1e',
      ),
    );
    part.join(ear, {
      at: [side * 0.4, 2.26, -0.68],
      turn: [0, side > 0 ? 0 : Math.PI, 0],
    });
  }
  // A collar with a brass tag, and a coat like the one on the rest of it.
  part.add(
    'gloss',
    new TorusGeometry(0.43, 0.075, pick(detail, 10, 6, 4), pick(detail, 34, 18, 10)),
    {
      at: [0, 1.36, -0.62],
      turn: [Math.PI / 2 - 0.28, 0, 0],
      colour: RED,
    },
  );
  part.add('gold', new CylinderGeometry(0.13, 0.13, 0.035, pick(detail, 20, 12, 7)), {
    at: [0, 1.1, -1.08],
    turn: [Math.PI / 2 - 0.2, 0, 0],
    colour: PAINT.gold,
  });
  for (let stud = 0; stud < pick(detail, 12, 8, 0); stud++) {
    const angle = (stud / pick(detail, 12, 8, 1)) * Math.PI * 2;
    part.add('gold', new SphereGeometry(0.035, 7, 5), {
      at: [Math.sin(angle) * 0.5, 1.36 + Math.cos(angle) * 0.14, -0.62 + Math.cos(angle) * 0.48],
      colour: PAINT.gold,
    });
  }
  for (const side of [-1, 1]) {
    part.add('gold', new CylinderGeometry(0.13, 0.09, 0.14, pick(detail, 18, 10, 6)), {
      at: [side * 0.4, 0.86, -1.03],
      turn: [-Math.PI / 2, 0, 0],
      colour: PAINT.brass,
    });
    part.add('bulb', new CylinderGeometry(0.105, 0.105, 0.03, pick(detail, 18, 10, 6)), {
      at: [side * 0.4, 0.86, -1.11],
      turn: LYING,
      colour: PAINT.bulb,
    });
  }
  // A bowler hat, tipped forwards.
  part.add('cloth', new CylinderGeometry(0.4, 0.4, 0.04, pick(detail, 30, 16, 9)), {
    at: [0, 2.46, -0.7],
    turn: [0.1, 0, -0.06],
    colour: '#2f5f8a',
  });
  part.add('cloth', new SphereGeometry(0.28, pick(detail, 24, 14, 8), pick(detail, 12, 7, 4)), {
    at: [0, 2.54, -0.7],
    size: [1, 0.9, 1],
    colour: '#2f5f8a',
  });
  part.add(
    'cloth',
    new TorusGeometry(0.275, 0.03, pick(detail, 7, 5, 3), pick(detail, 24, 14, 8)),
    {
      at: [0, 2.5, -0.7],
      turn: LYING,
      colour: '#f0cf86',
    },
  );
  return part;
}

/** A bone that lies along X, with its flat side towards +Z. */
function bone(
  part: Part,
  at: Point,
  turn: Point,
  long: number,
  detail: Detail,
  colour = '#f7eed8',
): void {
  const [half, thick] = [long / 2, long * 0.105];
  const form = blend(
    thick * 0.6,
    limb([-half, 0, 0], [half, 0, 0], thick),
    mirrored(ball([half, thick * 0.95, 0], thick * 1.35)),
    mirrored(ball([half, -thick * 0.95, 0], thick * 1.35)),
  );
  const reach: Point = [half + thick * 2, thick * 3, thick * 2];
  part.add(
    'gloss',
    sculpt(
      form,
      [-reach[0], -reach[1], -reach[2]],
      reach,
      thick * pick(detail, 0.42, 0.62, 1.1),
      () => colour,
    ),
    { at, turn },
  );
}

/** A paw print, flat on the ground. */
function paw(part: Part, [x, y, z]: Point, turn: number, size: number, detail: Detail): void {
  if (detail === 2) return;
  const own = new Part();
  for (const [px, pz, rx, rz] of [
    [0, 0.12, 0.2, 0.16],
    [-0.24, -0.1, 0.075, 0.1],
    [-0.09, -0.21, 0.075, 0.1],
    [0.09, -0.21, 0.075, 0.1],
    [0.24, -0.1, 0.075, 0.1],
  ] as const) {
    own.add('gloss', new CylinderGeometry(1, 1, 0.012, pick(detail, 16, 9, 5)), {
      at: [px, 0, pz],
      size: [rx, 1, rz],
      colour: '#8a5a3a',
    });
  }
  part.join(own, { at: [x, y, z], turn: [0, turn, 0], size });
}

/** The kennel: a roof on posts right over the road, with a round-topped door at each end. */
function kennel(part: Part, detail: Detail): void {
  const [left, right, back, front] = [-6.0, 6.0, -4.45, 0.75];
  const [eave, ridge] = [2.95, 5.0];
  const middle = (front + back) / 2;
  for (const end of [left, right]) {
    const count = pick(detail, 22, 11, 7);
    const wide = (front - back) / count;
    for (let board = 0; board < count; board++) {
      const z = back + (board + 0.5) * wide;
      const top = eave + (ridge - eave) * (1 - Math.abs(z - middle) / ((front - back) / 2)) - 0.05;
      const across = (z - ROAD_Z) / 1.32;
      const isOpen = Math.abs(across) < 1;
      const low = isOpen ? 2.6 + Math.sqrt(1 - across ** 2) * 0.55 : 0.05;
      if (top - low < 0.05) continue;
      part.box('wood', [0.1, top - low, wide - (detail === 2 ? 0 : 0.015)], {
        at: [end, (top + low) / 2, z],
        colour: '#c2403a',
        vary: 0.1,
      });
    }
    // A cream arch round the door.
    const out = Math.sign(end) * 0.07;
    part.add(
      'gloss',
      tube(
        Array.from({ length: 13 }, (_, index): Point => {
          const angle = (index / 12) * Math.PI;
          return [end + out, 2.6 + Math.sin(angle) * 0.55, ROAD_Z + Math.cos(angle) * 1.34];
        }),
        0.085,
        detail,
      ),
      { colour: '#fbf3df' },
    );
    for (const side of [-1, 1]) {
      beam(
        part,
        [end + out, 0.05, ROAD_Z + side * 1.34],
        [end + out, 2.62, ROAD_Z + side * 1.34],
        0.15,
        '#fbf3df',
        0.03,
      );
      beam(
        part,
        [end + out, eave - 0.1, side > 0 ? front + 0.3 : back - 0.02],
        [end + out, ridge + 0.02, middle],
        0.18,
        '#fbf3df',
        0.03,
      );
    }
    bone(
      part,
      [end + out * 1.6, 3.95, middle],
      [0, (Math.sign(end) * Math.PI) / 2, 0],
      1.0,
      detail,
    );
  }
  gable(
    part,
    {
      left: left - 0.3,
      right: right + 0.3,
      front: front + 0.4,
      back: back - 0.02,
      eave: eave - 0.05,
      ridge,
      colour: '#4f7f94',
      rows: pick(detail, 8, 6, 3),
    },
    detail,
  );
  part.add('gloss', new CylinderGeometry(0.1, 0.1, right - left + 0.7, pick(detail, 12, 8, 5)), {
    at: [0, ridge + 0.03, middle],
    turn: [0, 0, Math.PI / 2],
    colour: '#fbf3df',
  });
  for (const x of [-3, 0, 3]) {
    for (const z of [back + 0.06, front]) {
      beam(part, [x, 0.05, z], [x, eave, z], 0.2, '#fbf3df', 0.03);
      if (z !== front) continue;
      for (const side of [-1, 1]) {
        beam(part, [x, eave - 0.75, z], [x + side * 0.6, eave - 0.08, z], 0.12, '#fbf3df', 0.03);
      }
    }
  }
  beam(part, [left, eave - 0.04, front], [right, eave - 0.04, front], 0.18, '#fbf3df', 0.03);
  beam(
    part,
    [left, eave - 0.04, back + 0.06],
    [right, eave - 0.04, back + 0.06],
    0.18,
    '#fbf3df',
    0.03,
  );
  // A low fence of boards along the back, each with a round top.
  const pales = pick(detail, 40, 20, 8);
  for (let pale = 0; pale < pales; pale++) {
    const x = left + 0.15 + ((right - left - 0.3) * (pale + 0.5)) / pales;
    part.add(
      'wood',
      rounded([((right - left) / pales) * 0.8, 0.95, 0.06], 0.03, detail === 0 ? 1 : 2),
      {
        at: [x, 0.5, back + 0.06],
        colour: '#c2403a',
        vary: 0.1,
      },
    );
  }
  for (let light = 0; light < 7; light++) {
    bulb(part, [-4.8 + light * 1.6, eave - 0.24, front - 0.05], 0.09, detail);
  }
}

/** A huge dish of biscuits. */
function dish(part: Part, [x, y, z]: Point, detail: Detail): void {
  part.add(
    'gloss',
    turned(
      [
        [0, 0.02],
        [1.12, 0],
        [1.14, 0.08],
        [0.92, 0.6],
        [0.86, 0.66],
        [0.78, 0.6],
        [0.74, 0.44],
        [0, 0.42],
      ],
      detail,
      40,
    ),
    { at: [x, y, z], colour: '#2f8fb8' },
  );
  for (let biscuit = 0; biscuit < pick(detail, 9, 6, 3); biscuit++) {
    const angle = biscuit * 2.4;
    const out = 0.12 + (biscuit % 3) * 0.19;
    bone(
      part,
      [x + Math.cos(angle) * out, y + 0.6 + (biscuit % 2) * 0.12, z + Math.sin(angle) * out],
      [0.4 + biscuit, angle, 0.3],
      0.55,
      detail === 0 ? 1 : 2,
      biscuit % 2 ? '#d9a05c' : '#c4813f',
    );
  }
}

function site(detail: Detail): Part {
  const part = new Part();
  part.add('matte', rounded([20.7, 0.1, 8.7], 0.04, detail), {
    at: [0, 0.02, 0],
    colour: '#8fb078',
  });
  paving(part, [-8, 8], [EDGE + 0.04, 2.8], KERB, 0.8, ['#ecdcb9', '#dfcb9f'], detail);
  for (const x of [WAY_IN, WAY_OUT]) {
    part.add('matte', soft([1.9, 0.16, 1.7], 0.04, detail), {
      at: [x, 0.09, 3.55],
      turn: [0.08, 0, 0],
      colour: '#dfcb9f',
    });
  }
  part.box('gloss', [11.4, 0.02, 0.12], {
    at: [0, KERB + 0.008, EDGE + 0.22],
    colour: PAINT.yellow,
  });
  kennel(part, detail);
  // Somebody has walked across the wet paving.
  for (let step = 0; step < 9; step++) {
    paw(
      part,
      [-6.2 + step * 0.72, KERB + 0.012, 2.35 - step * 0.28 + (step % 2) * 0.34],
      -1.2,
      0.62,
      detail,
    );
  }
  // The sign is a bone along the roof.
  bone(part, [0, 4.62, 0.62], [0, 0, 0], 6.6, detail);
  sign(
    part,
    'LAND TRAIN',
    { at: [0, 4.62, 1.28], wide: 5.1, high: 0.86, board: '#2f5f8a', size: 0.5 },
    detail,
  );
  for (const x of [-1.9, 1.9]) {
    bar(part, 'metal', [x, 4.2, 1.2], [x, 3.5, 0.3], 0.04, PAINT.iron, detail);
  }
  dish(part, [0, KERB, 1.75], detail);
  // A ball, and a stick that is far too long.
  part.add('gloss', new SphereGeometry(0.5, pick(detail, 28, 16, 9), pick(detail, 20, 11, 6)), {
    at: [3.2, KERB + 0.5, 1.9],
    colour: '#d1382e',
  });
  part.add(
    'gloss',
    new TorusGeometry(0.485, 0.045, pick(detail, 8, 5, 3), pick(detail, 32, 18, 10)),
    {
      at: [3.2, KERB + 0.5, 1.9],
      turn: [0.5, 0.3, 0],
      colour: '#fbf3df',
    },
  );
  bar(part, 'wood', [-4.4, KERB + 0.09, 1.6], [-2.0, KERB + 0.09, 2.1], 0.085, '#8a5f37', detail);
  bar(part, 'wood', [-3.2, KERB + 0.1, 1.86], [-2.7, KERB + 0.3, 1.4], 0.05, '#8a5f37', detail);
  for (const x of [-4.4, 4.6]) {
    seat(
      part,
      { at: [x, KERB + 0.5, 0.35], width: 1.6, back: 0.55, colour: '#2f5f8a', legs: 0.42 },
      detail,
    );
  }
  for (const x of [-7.4, 7.4]) {
    lamp(part, [x, KERB, 2.4], 2.7, detail, { colour: '#c2403a' });
    // A little signpost shaped like a bone on every lamp.
    bone(part, [x, KERB + 1.9, 2.52], [0, 0, 0], 0.9, detail === 0 ? 1 : 2);
  }
  // Flowerbeds edged with half-buried bones.
  for (const [from, to] of [
    [-4.7, -0.6],
    [0.6, 4.7],
  ] as const) {
    part.add('matte', soft([to - from, 0.16, 0.75], 0.05, detail), {
      at: [(from + to) / 2, 0.1, 3.5],
      colour: '#6b4a30',
    });
    for (let plant = 0; plant < 6; plant++) {
      const colours = ['#f2b632', '#d9536f', '#fbf3df'];
      posy(
        part,
        [from + 0.4 + (plant * (to - from - 0.8)) / 5, 0.14, 3.5],
        0.33,
        detail,
        colours[plant % 3],
      );
    }
  }
  for (const [x, z] of [
    [-9.4, 2.9],
    [9.4, 2.9],
    [-9.2, 0.6],
    [9.2, 0.6],
  ] as const) {
    posy(part, [x, 0.06, z], 0.5, detail, '#f2b632');
  }
  frontage(part, 10.35, [3.2, 4.35], [WAY_IN, WAY_OUT], detail);
  return part;
}

export default {
  build: (detail) => ({
    static: site(detail),
    head: head(detail),
    'body-0': body(0, detail),
    'body-1': body(1, detail),
    tail: tail(detail),
    wheel: roadWheel(
      { radius: 0.27, width: 0.14, spokes: 0, rim: RED, hub: PAINT.gold, disc: '#f0cf86' },
      detail,
    ),
  }),
  shading: 0.55,
  isApart: true,
} satisfies ModelSource;
