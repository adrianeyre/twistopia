import { CylinderGeometry, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import lake from '../../../src/simulation/content/rides/swan-boats.json' with { type: 'json' };
import { PAINT, archway, bar, bulb, finial, tube } from '../kit/fairground.ts';
import { fern, heightOf, land, rock, scatter, tufts } from '../kit/landscape.ts';
import type { Ground } from '../kit/landscape.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { Blades, spread } from '../kit/plants.ts';
import { around, halo, polar, roof, stage } from '../kit/round.ts';
import { platform } from '../kit/rustic.ts';
import { ball, blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';
import { foamParts, surface, waterway } from '../kit/waterways.ts';
import {
  fence,
  heart,
  hullOf,
  gunwale,
  lamp,
  lilies,
  posy,
  rushes,
  seat,
  sign,
  sinew,
  widened,
} from '../kit/waterways-rides.ts';
import type { Hull, Point } from '../kit/waterways-rides.ts';

const HALF = [14.85, 13.35] as const;
const [WAY_IN, WAY_OUT] = [-4.5, 4.5];
const LEVEL = 0.5;
const DECK = 0.85;
const [ROSE, LILAC, SKY] = ['#d9536f', '#8f7fc4', '#3f86b5'];
const STAND = { x: 0, z: 2.9 } as const;
const NEST = { x: 7.6, z: -1.4, radius: 1.5, level: LEVEL } as const;
const WILLOW = [-7.6, 0.95, -3.4] as const;

const GROUND: Ground = {
  half: HALF,
  bank: 0.36,
  rough: 0.1,
  margin: 0.35,
  hills: [{ x: WILLOW[0], z: WILLOW[2], radius: 3, height: 0.35 }],
  pools: [NEST],
  level: [
    { x: 0, z: 12.3, width: 40, depth: 4, y: 0.06 },
    { x: STAND.x, z: STAND.z, width: 3.2, depth: 3, y: 0.82 },
  ],
};

/** One curved feather that lies along -Z to +Z, wide in the middle. */
function feather(
  part: Part,
  at: Point,
  turn: Point,
  long: number,
  wide: number,
  colour: string,
  detail: Detail,
): void {
  part.add('gloss', new SphereGeometry(1, pick(detail, 7, 5, 4), pick(detail, 5, 4, 3)), {
    at,
    turn,
    size: [0.035, wide, long],
    colour,
  });
}

/** A swan for two. The top of the water is at 0, and it swims along -Z. */
function swan(kind: number, detail: Detail): Part {
  const part = new Part();
  const { length, width, seats } = lake.motion.boat;
  const [down, shade, beak] =
    kind === 2 ? ['#34333c', '#4b4a56', '#d1382e'] : ['#fbf8f0', '#e6e2d8', '#ee8a2a'];
  const paint = [ROSE, SKY, PAINT.gold][kind] as string;
  const hull: Hull = {
    length,
    width,
    rim: 0.46,
    keel: -0.26,
    floor: 0.07,
    sheer: [0.22, 0.34],
    ends: [0.3, 0.16],
    taper: [0.42, 0.45],
    square: 2.2,
    outside: down,
    inside: kind === 2 ? '#6b2f35' : '#e9d3c0',
    edge: PAINT.gold,
    edgeMaterial: 'gold',
  };
  hullOf(part, hull, detail);
  // The neck is one long curve, and the head looks down its beak at the water.
  const neck = blend(
    0.09,
    sinew([
      [0, 0.24, -0.98, 0.2],
      [0, 0.62, -1.33, 0.145],
      [0, 1.02, -1.24, 0.1],
      [0, 1.4, -1.03, 0.085],
      [0, 1.68, -1.08, 0.085],
      [0, 1.72, -1.24, 0.09],
    ]),
    egg([0, 1.72, -1.24], [0.1, 0.105, 0.17]),
  );
  part.add(
    'gloss',
    sculpt(
      neck,
      [-0.26, 0.1, -1.62],
      [0.26, 1.9, -0.72],
      pick(detail, 0.042, 0.07, 0.14),
      () => down,
    ),
  );
  part.add(
    'gloss',
    sculpt(
      blend(
        0.03,
        limb([0, 1.7, -1.36], [0, 1.6, -1.6], 0.062, 0.032),
        ball([0, 1.76, -1.36], 0.035),
      ),
      [-0.1, 1.5, -1.7],
      [0.1, 1.85, -1.28],
      pick(detail, 0.026, 0.045, 0.09),
      () => beak,
    ),
  );
  // Folded wings: three rows of feathers, each over the one below.
  const rows = pick(detail, 3, 3, 1);
  for (const side of [-1, 1]) {
    for (let row = 0; row < rows; row++) {
      const count = pick(detail, 8, 5, 3);
      for (let index = 0; index < count; index++) {
        const share = index / (count - 1);
        const z = -0.72 + share * 1.55 + row * 0.1;
        const { half } = gunwale(hull, Math.min(0.92, z / length + 0.5));
        const lift = 0.42 + Math.sin(Math.min(1, share * 0.75 + 0.1) * Math.PI) * 0.26;
        feather(
          part,
          [side * (half + 0.035 + (2 - row) * 0.022), 0.3 + lift * 0.4 + row * 0.13, z],
          [-0.42 - share * 0.16, side * -0.12, side * (-0.14 + row * 0.05)],
          0.36 + row * 0.03,
          0.115,
          row === 2 && kind !== 2 ? '#fffdf6' : index % 2 ? down : shade,
          detail,
        );
      }
    }
  }
  for (let index = -2; index <= 2; index++) {
    feather(
      part,
      [index * 0.09, 0.82 - Math.abs(index) * 0.05, 1.32],
      [-0.75, index * 0.2, index * 0.45],
      0.27,
      0.1,
      index % 2 ? shade : down,
      detail,
    );
  }
  const place = seats[0];
  seat(
    part,
    {
      at: [0, place?.y ?? 0.46, place?.z ?? 0],
      width: 1.16,
      back: 0.46,
      colour: paint,
      legs: 0.38,
    },
    detail,
  );
  if (detail === 2) return part;
  for (const side of [-1, 1]) {
    part.add('gloss', new SphereGeometry(0.02, 8, 6), {
      at: [side * 0.088, 1.76, -1.3],
      colour: kind === 2 ? '#f7e9d0' : '#1b1512',
    });
    // Pedals, and a handle for each rider.
    bar(
      part,
      'metal',
      [side * 0.31, 0.16, -0.52],
      [side * 0.31, 0.3, -0.62],
      0.02,
      PAINT.steel,
      detail,
    );
    part.add('matte', new CylinderGeometry(0.05, 0.05, 0.2, 8), {
      at: [side * 0.31, 0.3, -0.63],
      turn: [0, 0, Math.PI / 2],
      colour: '#33363a',
    });
  }
  // The rudder's handle stands between the seats.
  bar(part, 'gold', [0, 0.1, -0.22], [0, 0.62, -0.3], 0.02, PAINT.brass, detail);
  part.add('gloss', new SphereGeometry(0.055, 12, 9), { at: [0, 0.65, -0.305], colour: PAINT.red });
  // A garland round the neck, and a crown on one of them.
  part.add('gloss', new TorusGeometry(0.17, 0.035, 8, 20), {
    at: [0, 0.8, -1.33],
    turn: [1.1, 0, 0],
    colour: paint,
  });
  part.add('gold', heart(0.17, 0.04, detail), {
    at: [0, 0.72, -1.55],
    turn: [0.3, Math.PI, 0],
    colour: PAINT.gold,
  });
  if (kind === 0) {
    for (let point = 0; point < 7; point++) {
      const [x, , z] = polar((point / 7) * Math.PI * 2, 0.065, 0);
      part.add('gold', new CylinderGeometry(0.002, 0.022, 0.09, 5), {
        at: [x, 1.86, -1.22 + z],
        colour: PAINT.gold,
      });
    }
    part.add('gold', new CylinderGeometry(0.075, 0.07, 0.04, 14), {
      at: [0, 1.82, -1.22],
      colour: PAINT.gold,
    });
  }
  return part;
}

/** Four cygnets in a line behind their mother, some way out from the middle of their circle. */
function family(detail: Detail): Part {
  const part = new Part();
  const bird = (angle: number, size: number, isGrown: boolean): void => {
    const body = blend(
      0.05,
      egg([0, 0.1, 0.05], [0.17, 0.15, 0.27]),
      limb([0, 0.16, -0.16], [0, isGrown ? 0.52 : 0.3, -0.2], 0.06, 0.045),
      egg([0, isGrown ? 0.55 : 0.33, -0.24], [0.06, 0.06, 0.085]),
      mirrored(egg([0.13, 0.16, 0.08], [0.05, 0.1, 0.2])),
      limb([0, 0.18, 0.26], [0, 0.24, 0.36], 0.05, 0.02),
    );
    const own = new Part();
    own.add(
      'matte',
      sculpt(
        body,
        [-0.24, -0.02, -0.36],
        [0.24, 0.66, 0.42],
        pick(detail, isGrown ? 0.036 : 0.05, 0.075, 0.13),
        () => (isGrown ? '#fbf8f0' : '#a9a49c'),
      ),
    );
    if (detail < 2) {
      own.add('gloss', new CylinderGeometry(0.008, 0.03, 0.11, 6), {
        at: [0, isGrown ? 0.54 : 0.32, -0.36],
        turn: [-Math.PI / 2 - 0.1, 0, 0],
        colour: isGrown ? '#ee8a2a' : '#4c4844',
      });
    }
    part.join(own, { at: polar(angle, 0.95, -0.02), turn: [0, angle - Math.PI / 2, 0], size });
  };
  bird(0, 1.15, true);
  for (let index = 0; index < 4; index++) bird(-0.75 - index * 0.5, 0.72, false);
  return part;
}

/** A dragonfly, out from the middle of the circle that it flies in. */
function dragonfly(detail: Detail): Part {
  const part = new Part();
  const own = new Part();
  own.add('gloss', new CylinderGeometry(0.018, 0.012, 0.36, pick(detail, 8, 5, 3)), {
    at: [0, 0, 0.14],
    turn: [Math.PI / 2, 0, 0],
    colour: '#2f9fb8',
  });
  own.add('gloss', new SphereGeometry(0.038, pick(detail, 10, 6, 4), pick(detail, 8, 5, 3)), {
    at: [0, 0.005, -0.06],
    colour: '#1f6f8a',
  });
  for (const side of [-1, 1]) {
    for (const [z, long] of [
      [-0.02, 0.24],
      [0.07, 0.21],
    ] as const) {
      own.add('glass', new SphereGeometry(1, pick(detail, 10, 6, 4), pick(detail, 5, 4, 3)), {
        at: [side * long * 0.95, 0.03, z],
        turn: [0, side * (z < 0 ? 0.2 : -0.15), side * 0.2],
        size: [long, 0.004, 0.045],
        colour: '#d9f2f4',
      });
    }
  }
  part.join(own, { at: [1.5, 0, 0] });
  return part;
}

/** A weeping willow, whose branches hang down all round it like a curtain. */
function willow(part: Part, [x, y, z]: readonly [number, number, number], detail: Detail): void {
  const trunk = (index: number): Point => {
    const turn = index * 1.3;
    return [x + Math.sin(turn) * 0.75, y + 3.9, z + Math.cos(turn) * 0.75];
  };
  part.add(
    'wood',
    new CylinderGeometry(0.24, 0.42, 2.7, pick(detail, 14, 8, 6), pick(detail, 5, 2, 1)),
    { at: [x, y + 1.2, z], colour: '#6f5a41' },
  );
  for (let index = 0; index < 5; index++) {
    const end = trunk(index);
    part.add(
      'wood',
      tube([[x, y + 2.3, z], [(x + end[0]) / 2, y + 3.2, (z + end[2]) / 2], end], 0.12, detail),
      { colour: '#6f5a41' },
    );
  }
  const blades = new Blades();
  const strands = pick(detail, 110, 55, 28);
  const greens = ['#7fae4e', '#8fbb58', '#6c9c45', '#a3c767'];
  for (let strand = 0; strand < strands; strand++) {
    const turn = strand * 2.39996;
    const ring = Math.sqrt((strand + 0.5) / strands);
    const out = new Vector3(Math.sin(turn), 0, Math.cos(turn));
    const top = new Vector3(x, y + 4.75 - ring * 0.55, z).addScaledVector(out, ring * 1.5);
    const reach = 0.5 + ring * 0.85;
    const fall = spread(1.9, 3) * (0.6 + ring * 0.42);
    const at = (share: number) =>
      top
        .clone()
        .addScaledVector(out, reach * Math.sqrt(share))
        .add(new Vector3(0, 0.35 * Math.sin(share * 2.4) - fall * share ** 1.5, 0));
    const pieces = pick(detail, 9, 5, 2);
    const colour = greens[strand % greens.length] as string;
    for (let piece = 0; piece < pieces; piece++) {
      const base = at(piece / pieces);
      const tip = at((piece + 1.25) / pieces);
      const wide = pick(detail, 0.13, 0.22, 0.5);
      for (const side of detail === 0 ? [-1, 1] : [0]) {
        const aside = new Vector3(out.z, 0, -out.x).multiplyScalar(side * 0.13);
        blades.add({
          base,
          tip: tip.clone().add(aside),
          width: wide,
          facing: out.clone().setY(0.35).normalize(),
          colour,
        });
      }
    }
  }
  part.add('leaf', blades.geometry());
}

/** The bandstand: eight slim columns, and a roof like an onion with a golden heart on top. */
function bandstand(detail: Detail): Part {
  const part = new Part();
  stage(part, 1.75, 0.42, { edge: '#ded3bf', floor: '#c89a63' }, detail);
  around(8, (angle) => {
    const [x, , z] = polar(angle, 1.52, 0);
    part.add('gloss', new CylinderGeometry(0.05, 0.065, 2.5, pick(detail, 12, 8, 5)), {
      at: [x, 1.65, z],
      colour: PAINT.white,
    });
    if (detail === 2) return;
    for (const y of [0.52, 2.72]) {
      part.add('gold', new TorusGeometry(0.075, 0.025, 6, 14), {
        at: [x, y, z],
        turn: [Math.PI / 2, 0, 0],
        colour: PAINT.gold,
      });
    }
    const [bx, , bz] = polar(angle + Math.PI / 4, 1.52, 0);
    const isOpen = Math.abs(angle) < 0.1;
    // A lace arch between each pair of columns, and a rail with hearts in it.
    part.add(
      'gloss',
      tube(
        [0, 0.25, 0.5, 0.75, 1].map((share): Point => [
          x + (bx - x) * share,
          2.42 + Math.sin(share * Math.PI) * 0.36,
          z + (bz - z) * share,
        ]),
        0.03,
        detail,
      ),
      { colour: PAINT.white },
    );
    if (isOpen) return;
    for (const y of [0.6, 1.12]) bar(part, 'gloss', [x, y, z], [bx, y, bz], 0.025, PAINT.white, 1);
    for (const share of [0.3, 0.7]) {
      part.add('gloss', heart(0.32, 0.03, 1), {
        at: [x + (bx - x) * share, 0.86, z + (bz - z) * share],
        turn: [0, angle + Math.PI / 8, 0],
        colour: ROSE,
      });
    }
  });
  const outline = (share: number) => {
    const swell = Math.sin(share * Math.PI) * 0.34 * (1 - share);
    return [0.06 + 2.0 * share ** 1.25 + swell, 4.55 - 1.75 * share ** 0.72] as const;
  };
  roof(
    part,
    {
      outline,
      panels: 16,
      material: 'gloss',
      colours: ['#4a9a9a', '#f6e8c8'],
      puff: 0.05,
      lining: '#e9d9b8',
      tongue: 0.1,
    },
    detail,
  );
  part.add('gloss', new CylinderGeometry(1.75, 1.75, 0.08, pick(detail, 40, 20, 10)), {
    at: [0, 2.88, 0],
    colour: '#f0dfc0',
  });
  part.add('gold', new TorusGeometry(2.05, 0.05, pick(detail, 8, 5, 3), pick(detail, 48, 24, 12)), {
    at: [0, 2.82, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: PAINT.gold,
  });
  halo(part, 2.1, 2.76, 32, 0.05, detail);
  finial(part, [0, 4.5, 0], 0.22, detail);
  part.add('gold', heart(0.62, 0.12, detail), { at: [0, 5.28, -0.06], colour: PAINT.gold });
  return part;
}

function site(detail: Detail): Part {
  const part = new Part();
  const way = widened(waterway(lake), 1.65);
  const height = heightOf(way, GROUND);
  land(
    part,
    GROUND,
    height,
    {
      grass: ['#79a84f', '#86b45a', '#6d9c48', '#91bb62'],
      rock: ['#a59a80', '#b8ad92'],
      shore: '#b9a878',
    },
    detail === 0 ? 1 : 2,
  );
  surface(part, way, 2.35, detail);
  part.add('water', new CylinderGeometry(2.2, 2.2, 0.02, pick(detail, 40, 20, 10)), {
    at: [NEST.x, LEVEL - 0.01, NEST.z],
    colour: '#2b7f8f',
  });
  part.join(bandstand(detail), { at: [STAND.x, 0.76, STAND.z] });
  willow(part, WILLOW, detail);
  // A round bench under the willow.
  part.add('wood', new TorusGeometry(0.85, 0.09, pick(detail, 6, 5, 3), pick(detail, 30, 16, 8)), {
    at: [WILLOW[0], WILLOW[1] + 0.5, WILLOW[2]],
    turn: [Math.PI / 2, 0, 0],
    size: [1, 1, 0.6],
    colour: PAINT.white,
  });

  platform(
    part,
    {
      left: -6.6,
      right: 6.6,
      near: 9.42,
      far: 11.9,
      top: DECK,
      front: 13.1,
      ways: [WAY_IN, WAY_OUT],
    },
    detail,
  );
  // The sign hangs between two posts, under a heart full of bulbs.
  for (const side of [-1, 1]) {
    part.add('gloss', new CylinderGeometry(0.07, 0.09, 3.1, pick(detail, 14, 8, 5)), {
      at: [side * 2.2, DECK + 1.55, 11.75],
      colour: PAINT.white,
    });
    finial(part, [side * 2.2, DECK + 3.1, 11.75], 0.2, detail);
    lamp(part, [side * 6.3, DECK, 11.6], 1.9, detail, { colour: '#3f7f6f' });
  }
  sign(
    part,
    'SWAN BOATS',
    { at: [0, DECK + 2.65, 11.75], wide: 4.6, high: 0.72, board: '#3f7f6f', both: true },
    detail,
  );
  part.add('gloss', heart(1.1, 0.12, detail), {
    at: [0, DECK + 3.6, 11.69],
    colour: ROSE,
  });
  if (detail < 2) {
    for (let index = 0; index < 18; index++) {
      const turn = (index / 18) * Math.PI * 2;
      // The usual curve of a heart.
      const x = 16 * Math.sin(turn) ** 3;
      const y =
        13 * Math.cos(turn) - 5 * Math.cos(2 * turn) - 2 * Math.cos(3 * turn) - Math.cos(4 * turn);
      bulb(part, [x * 0.033, DECK + 3.62 + y * 0.034, 11.83], 0.04, detail);
    }
  }

  // Water lilies wherever the boats do not go, and rushes along the banks.
  const away = (x: number, z: number) => {
    let least = Infinity;
    for (let at = 0; at < way.length; at += 0.5) {
      const [px, , pz] = way.at(at, 0, 0);
      least = Math.min(least, Math.hypot(px - x, pz - z));
    }
    return least;
  };
  const inWater = scatter(pick(detail, 22, 16, 8), [HALF[0], HALF[1]], 1.1, (x, z) => {
    const far = away(x, z);
    return far > 1.55 && far < 1.95 && z < 9;
  });
  lilies(part, inWater, LEVEL, detail);
  const onBank = scatter(pick(detail, 34, 18, 6), [HALF[0] - 0.6, HALF[1] - 0.6], 0.9, (x, z) => {
    const far = away(x, z);
    return far > 1.95 && far < 2.35 && z < 9;
  });
  for (const [x, z] of onBank)
    rushes(part, [x, height(x, z) - 0.03, z], 0.5 + random() * 0.25, detail);
  const dry = scatter(pick(detail, 80, 40, 12), [HALF[0] - 0.7, HALF[1] - 0.7], 0.8, (x, z) => {
    const isClear =
      Math.hypot(x - STAND.x, z - STAND.z) > 2.6 &&
      Math.hypot(x - WILLOW[0], z - WILLOW[2]) > 1.3 &&
      Math.hypot(x - NEST.x, z - NEST.z) > 2.4;
    return isClear && away(x, z) > 2.45 && z < 8.6;
  });
  const flowers = ['#e4574a', '#f2b632', LILAC, '#f4a3bb', '#fbf6ea'];
  dry.forEach(([x, z], index) => {
    const at: Point = [x, height(x, z), z];
    if (index % 3 === 0) posy(part, at, 0.34 + random() * 0.16, detail, flowers[index % 5]);
    else if (index % 9 === 1) rock(part, at, 0.26, detail === 0 ? 1 : 2);
    else if (index % 5 === 1) fern(part, at, 0.42, detail);
  });
  tufts(
    part,
    dry.map(([x, z]) => [x + 0.3, height(x + 0.3, z), z] as const),
    detail,
  );
  // Beds of roses round the bandstand, in a ring that opens at the front.
  around(18, (angle, index) => {
    if (Math.abs(Math.sin(angle / 2)) < 0.2 || (detail > 0 && index % 2)) return;
    const [x, , z] = polar(angle, 2.25, 0);
    posy(part, [STAND.x + x, 0.8, STAND.z + z * 0.9], 0.3, detail, index % 2 ? ROSE : '#fbf6ea');
  });
  fence(part, HALF, [WAY_IN, WAY_OUT], detail);
  archway(part, [WAY_IN, 0, HALF[1]], true, detail);
  archway(part, [WAY_OUT, 0, HALF[1]], false, detail);
  return part;
}

export default {
  build: (detail) => ({
    static: site(detail),
    'boat-0': swan(0, detail),
    'boat-1': swan(1, detail),
    'boat-2': swan(2, detail),
    cygnets: family(detail),
    dragonfly: dragonfly(detail),
    // Boats without a splash still need nothing more than a few flecks of foam.
    ...foamParts(0.2, detail),
  }),
  shading: 0.55,
  isApart: true,
} satisfies ModelSource;
