import { ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import type { BufferGeometry } from 'three';
import { COASTER_STYLES } from '../../../src/simulation/coaster/styles.ts';
import type { MaterialName } from '../../../src/rendering/material-names.ts';
import { cutout, polygon } from './buildings.ts';
import { LEFT, LENGTH, RIGHT, bays, seatFor } from './coaster.ts';
import type { CarLook, Flat, Point } from './coaster.ts';
import { PAINT, bar, rounded, sheet, tube } from './fairground.ts';
import { lettering } from './letters.ts';
import { Part, between, pick } from './part.ts';
import type { Detail } from './part.ts';
import { blend, egg, limb, sculpt } from './sculpt.ts';

/**
 * Trains that hang under the rails, and the stations that hold their rails up. The origin of a car
 * is on the rails, as it is for every other Coaster, so its riders are below it, at negative Y. In
 * a station the rails are `RAILS` above the ground.
 */

type HangingStyle = 'inverted' | 'flying';
export const RAILS = COASTER_STYLES.inverted.build.base;
/** The middle of the crossbeams that the rails hang from. */
const BEAMS = 4.22;
/** Where the roof of a station begins, on top of those beams. */
export const HANGING_EAVES = 4.4;

export interface HangingLook extends Omit<CarLook, 'style' | 'holds' | 'floor'> {
  readonly style: HangingStyle;
}

/** The wheels round both rails, the beam between them, and the bar that joins each car to the next. */
function carriage(part: Part, { style, frame, wheel }: HangingLook, detail: Detail): void {
  const { build, train } = COASTER_STYLES[style];
  const { gauge } = build;
  const half = 0.42;
  const x = gauge + 0.07;
  for (const side of [-1, 1]) {
    // Everything stays inside the lights that run along the edge of the track.
    if (detail < 2) {
      part.add('metal', rounded([0.05, 0.34, half * 2 + 0.24], 0.02, detail), {
        at: [side * (x + 0.02), -0.12, 0],
        colour: frame,
      });
    }
    for (const z of [-half, half]) {
      const sides = pick(detail, 18, 9, 5);
      // The wheel that carries the weight runs along the top of the rail.
      part.add('metal', new CylinderGeometry(0.11, 0.11, 0.075, sides), {
        at: [side * x, 0.25, z],
        turn: [0, 0, Math.PI / 2],
        colour: PAINT.steel,
      });
      if (detail === 2) continue;
      part.add('gloss', new TorusGeometry(0.1, 0.026, 6, sides), {
        at: [side * x, 0.25, z],
        turn: [0, Math.PI / 2, 0],
        colour: wheel,
      });
      part.box('metal', [0.05, 0.4, 0.09], {
        at: [side * (x + 0.045), 0.08, z],
        colour: frame,
      });
      part.add('gloss', new CylinderGeometry(0.075, 0.075, 0.07, sides), {
        at: [side * gauge, -0.085, z],
        turn: [0, 0, Math.PI / 2],
        colour: wheel,
      });
    }
  }
  part.add('metal', rounded([gauge * 2 + 0.24, 0.1, 0.34], 0.03, detail), {
    at: [0, -0.24, 0],
    colour: frame,
  });
  if (detail === 2) return;
  part.add('metal', rounded([0.2, 0.12, train.carSpacing * 0.62], 0.04, detail), {
    at: [0, -0.25, 0],
    colour: frame,
  });
  bar(
    part,
    'metal',
    [0, -0.25, 0.4],
    [0, -0.25, train.carSpacing - 0.4],
    0.035,
    PAINT.iron,
    detail,
  );
}

/** A row of two chairs, with nothing under the riders' feet. */
export function hangingChairs(part: Part, look: HangingLook, detail: Detail): void {
  carriage(part, look, detail);
  const chair: CarLook = { ...look, holds: 'shoulder', floor: 0 };
  for (const seat of COASTER_STYLES.inverted.seats) {
    seatFor(part, chair, seat, detail);
    const [x, y, z] = [seat.x, seat.y, seat.z];
    // A strong back, joined to the beam above by an arm that passes behind the rider's head.
    part.add('metal', rounded([0.16, 1.06, 0.1], 0.04, detail), {
      at: [x, y + 0.5, z + 0.43],
      turn: [-0.14, 0, 0],
      colour: look.frame,
    });
    part.add(
      'metal',
      tube(
        [
          [x, y + 0.9, z + 0.5],
          [x, y + 1.08, z + 0.5],
          [x * 0.55, -0.27, z + 0.36],
          [0, -0.25, z + 0.16],
        ],
        0.055,
        detail,
      ),
      { colour: look.frame },
    );
  }
}

/** Two beds that riders lie under, face down. Padded straps hold each one from below. */
export function flyingBeds(part: Part, look: HangingLook, detail: Detail): void {
  const { frame, seat: shell, padding, bar: strap } = look;
  carriage(part, look, detail);
  for (const { x, y, z } of COASTER_STYLES.flying.seats) {
    const back = y + 0.17;
    part.add('gloss', rounded([0.56, 0.1, 1.5], 0.05, detail), {
      at: [x, back + 0.05, z + 0.12],
      colour: shell,
    });
    for (const place of [-0.4, 0.5]) {
      bar(
        part,
        'metal',
        [x, back + 0.08, z + place],
        [x * 0.62, -0.24, z + place * 0.5],
        0.05,
        frame,
        detail,
      );
    }
    if (detail === 2) continue;
    for (let row = 0; row < 5; row++) {
      part.add('gloss', rounded([0.46, 0.05, 0.22], 0.025, detail), {
        at: [x, back - 0.005, z - 0.42 + row * 0.27],
        colour: padding,
      });
    }
    for (const side of [-1, 1]) {
      // Over each shoulder, down the front of the body, and back up beside the hip.
      part.add(
        'gloss',
        tube(
          [
            [x + side * 0.12, back + 0.02, z - 0.56],
            [x + side * 0.12, y - 0.1, z - 0.53],
            [x + side * 0.12, y - 0.2, z - 0.32],
            [x + side * 0.15, y - 0.19, z - 0.02],
            [x + side * 0.27, y - 0.02, z + 0.06],
            [x + side * 0.27, back + 0.02, z + 0.08],
          ],
          0.042,
          detail,
        ),
        { colour: strap },
      );
      // Soft cuffs round the ankles.
      part.add('gloss', new TorusGeometry(0.075, 0.03, 6, pick(detail, 14, 8, 5)), {
        at: [x + side * 0.1, y + 0.0, z + 0.7],
        colour: strap,
      });
      part.add('gloss', rounded([0.05, 0.16, 0.5], 0.02, detail), {
        at: [x + side * 0.28, back, z - 0.2],
        colour: shell,
      });
    }
    part.add('gloss', rounded([0.34, 0.07, 0.34], 0.03, detail), {
      at: [x, y - 0.21, z - 0.16],
      colour: strap,
    });
    part.add('metal', rounded([0.1, 0.03, 0.1], 0.01, detail), {
      at: [x, y - 0.255, z - 0.16],
      colour: PAINT.steel,
    });
  }
}

export interface Hangers {
  readonly style: HangingStyle;
  readonly beam: string;
  readonly hanger: string;
  readonly material?: MaterialName;
  /** Round beams for a building made of logs or tubes. */
  readonly round?: boolean;
  readonly bays?: number;
  readonly thick?: number;
}

/** The beams across a station, and the clamps that hold the rails up under them. */
export function hangers(part: Part, look: Hangers, detail: Detail): void {
  const { style, beam, hanger, material = 'metal', round = false, thick = 0.2 } = look;
  const { rails } = COASTER_STYLES[style].build;
  const spine = RAILS + (rails === 'truss' ? 0.79 : 0.76);
  for (const z of bays(look.bays ?? 6)) {
    if (round) {
      bar(part, material, [LEFT - 0.05, BEAMS, z], [RIGHT, BEAMS, z], thick * 0.55, beam, detail);
    } else {
      part.box(material, [RIGHT - LEFT + 0.1, thick, thick * 0.8], {
        at: [(LEFT + RIGHT) / 2, BEAMS, z],
        colour: beam,
      });
    }
    part.add('metal', new CylinderGeometry(0.07, 0.07, BEAMS - spine, pick(detail, 12, 8, 4)), {
      at: [0, (BEAMS + spine) / 2, z],
      colour: hanger,
    });
    if (detail === 2) continue;
    part.add('metal', rounded([rails === 'truss' ? 0.86 : 0.4, 0.08, 0.26], 0.03, detail), {
      at: [0, spine + 0.02, z],
      colour: hanger,
    });
    for (const side of [-1, 1]) {
      bar(
        part,
        'metal',
        [side * 0.6, BEAMS - thick / 2, z],
        [side * 0.06, spine + 0.08, z],
        0.03,
        hanger,
        detail,
      );
    }
  }
}

/** Beams that run the length of the station, along the tops of its posts. */
export function plates(
  part: Part,
  material: MaterialName,
  colour: string,
  detail: Detail,
  thick = 0.2,
): void {
  for (const x of [LEFT, RIGHT - 0.1]) {
    part.box(
      material,
      [thick, thick, LENGTH],
      { at: [x, HANGING_EAVES - thick / 2 - 0.02, -LENGTH / 2], colour },
      pick(detail, 1.5, 3, 20),
    );
  }
}

/** The name of a Coaster in raised letters, facing the people who come to the platform. */
export function nameOver(
  part: Part,
  text: string,
  [x, y, z]: Point,
  look: { high: number; colour: string; material?: MaterialName; arch?: number },
  detail: Detail,
): void {
  part.join(lettering(text, { deep: 0.07, stroke: 0.19, ...look }, detail), {
    at: [x, y, z],
    turn: [0, Math.PI / 2, 0],
  });
}

export interface Plumage {
  /** Where the wing leaves the body, and where its tip is, for the right-hand wing. */
  readonly root: Point;
  readonly tip: Point;
  /** How far the wing arches above the straight line between them. */
  readonly arch: number;
  /** Length of the feathers at the body, and of the longest at the tip. */
  readonly chord: readonly [number, number];
  /** Feathers from the back row to the front one: long, middle and short. */
  readonly colours: readonly [string, string, string];
  /** Another colour for the ends of the long feathers. */
  readonly ends?: string;
  readonly count: number;
  /** How far the feathers at the tip swing round to point outwards, in radians. */
  readonly fan?: number;
  readonly material?: MaterialName;
}

/** One long feather with a raised quill, pointing along +Z from the origin. */
function feather(long: number, wide: number, detail: Detail): BufferGeometry {
  const rows = pick(detail, 5, 3, 1);
  const top = sheet(pick(detail, 4, 2, 2), rows, (u, v) => {
    const across = Math.sin(Math.PI * (0.12 + 0.86 * v ** 0.8)) ** 0.6 * (wide / 2);
    const place = (u - 0.5) * 2;
    return [place * across, 0.022 * (1 - place * place) - 0.05 * v * v * long, v * long];
  });
  return top;
}

/** A wing on each side, covered in rows of feathers that overlap like the tiles of a roof. */
export function wings(part: Part, look: Plumage, detail: Detail): void {
  const { root, tip, arch, chord, colours, ends, count, fan = 0.9, material = 'gloss' } = look;
  const at = (share: number, back: number, lift: number): Point => [
    root[0] + (tip[0] - root[0]) * share,
    root[1] + (tip[1] - root[1]) * share + Math.sin(Math.PI * share) * arch + lift,
    root[2] + (tip[2] - root[2]) * share + back,
  ];
  const total = pick(detail, count, Math.ceil(count * 0.6), Math.ceil(count * 0.35));
  for (const side of [-1, 1]) {
    const mirror = ([x, y, z]: Point): Point => [side * x, y, z];
    [0, 1, 2].slice(0, pick(detail, 3, 3, 1)).forEach((row) => {
      const [reach, lift] = [[1, 0.56, 0.3][row] as number, row * 0.018];
      for (let index = 0; index < total; index++) {
        const share = (index + 0.5 * (row % 2) + 0.4) / total;
        if (share > 1.02) continue;
        const long = (chord[0] + (chord[1] - chord[0]) * share ** 1.4) * reach;
        const span = Math.hypot(tip[0] - root[0], tip[2] - root[2]);
        const wide = (span / total) * (detail === 2 ? 2.4 : 2.1) * (row === 0 ? 1 : 0.9);
        const turn = side * fan * share ** 2.2;
        const steep = Math.atan2(tip[1] - root[1], tip[0] - root[0]) * side;
        const place = mirror(at(share, 0, lift));
        for (const face of [1, -1]) {
          // One skin above and one below, so that a feather can be seen from underneath too.
          part.add(material, feather(long, wide * face, detail), {
            at: [place[0], place[1] - (face < 0 ? 0.012 : 0), place[2]],
            turn: [0, turn, steep],
            colour: colours[row] as string,
            vary: 0.07,
          });
        }
        if (row === 0 && ends !== undefined && detail < 2) {
          const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
          for (const face of [1, -1]) {
            part.add(material, feather(long * 0.3, wide * 0.72 * face, detail), {
              at: [
                place[0] + sin * long * 0.72,
                place[1] - long * 0.03 + face * 0.014,
                place[2] + cos * long * 0.72,
              ],
              turn: [0.08, turn, steep],
              colour: ends,
            });
          }
        }
      }
    });
    // The bone along the front edge.
    const edge = [0, 0.25, 0.5, 0.75, 1].map((share) => mirror(at(share, -0.02, 0.02)));
    part.add(material, tube(edge, 0.05, detail), { colour: colours[2] });
  }
}

/** A thin sail or fin on each side, cut to an outline of distance out and distance back. */
export function fins(
  part: Part,
  material: MaterialName,
  outline: readonly Flat[],
  { at: [x, y, z], lean, thick = 0.04 }: { at: Point; lean: number; thick?: number },
  colour: string | ((x: number, y: number, z: number) => string),
  detail: Detail,
): void {
  for (const side of [-1, 1]) {
    const shape = polygon(
      (side > 0 ? outline : [...outline].reverse()).map(([out, back]): Flat => [side * out, back]),
    );
    const fin = new Part();
    fin.add(material, cutout(shape, thick, detail), { turn: [Math.PI / 2, 0, 0], colour });
    part.join(fin, { at: [side * x, y, z], turn: [0, 0, side * lean] });
  }
}

/** An eye that shines, on each side of a head. */
export function eyes(
  part: Part,
  [x, y, z]: Point,
  size: number,
  colour: string,
  detail: Detail,
  { slit = true }: { readonly slit?: boolean } = {},
): void {
  for (const side of [-1, 1]) {
    part.add('glow', new SphereGeometry(size, pick(detail, 14, 8, 5), pick(detail, 10, 6, 4)), {
      at: [side * x, y, z],
      colour,
    });
    if (!slit || detail === 2) continue;
    part.add('gloss', new SphereGeometry(size * 0.5, 10, 8), {
      at: [side * (x + size * 0.62), y, z - size * 0.34],
      size: [0.8, 1.35, 0.55],
      colour: '#0d0f12',
    });
  }
}

export interface BirdLook {
  readonly crown: string;
  readonly face: string;
  readonly throat: string;
  readonly beak: string;
  readonly beakTip: string;
  readonly eye: string;
  /** `hook` is for birds of prey, and `long` for birds of the sea. */
  readonly bill: 'hook' | 'long';
  /** Feathers that stand up at the back of the head. */
  readonly crest?: boolean;
  /** Where the neck goes to, behind the head. */
  readonly neck?: Point;
  readonly material?: MaterialName;
}

/** The head and neck of a bird that looks along -Z. Its head is at the origin, and 0.5 m across. */
export function birdHead(look: BirdLook, detail: Detail): Part {
  const { crown, face, throat, beak, beakTip, eye, bill, crest = false } = look;
  const { neck = [0, 0.12, 0.85], material = 'gloss' } = look;
  const part = new Part();
  const cell = pick(detail, 0.035, 0.06, 0.14);
  const head = blend(
    0.12,
    egg([0, 0, 0], [0.24, 0.23, 0.3]),
    egg([0, 0.05, -0.14], [0.17, 0.15, 0.2]),
    limb([0, 0.02, neck[2] > 0.5 ? 0.18 : 0.1], neck, 0.22, 0.24),
  );
  part.add(
    material,
    sculpt(
      head,
      [-0.34, Math.min(-0.34, neck[1] - 0.3), -0.42],
      [0.34, 0.46, neck[2] + 0.29],
      cell,
      (x, y, z) => {
        const line = y + Math.abs(x) * 0.25 - z * 0.12;
        return line > 0.03 ? crown : line > -0.09 ? face : throat;
      },
    ),
  );
  const hooked = bill === 'hook';
  const form = hooked
    ? blend(
        0.06,
        limb([0, 0.0, -0.24], [0, -0.01, -0.44], 0.125, 0.085),
        limb([0, -0.01, -0.44], [0, -0.14, -0.55], 0.08, 0.045),
        limb([0, -0.14, -0.55], [0, -0.25, -0.53], 0.042, 0.012),
      )
    : blend(
        0.05,
        limb([0, 0.0, -0.26], [0, -0.03, -0.74], 0.105, 0.06),
        limb([0, -0.03, -0.74], [0, -0.09, -0.86], 0.062, 0.03),
      );
  part.add(
    'gloss',
    sculpt(
      form,
      [-0.17, -0.34, hooked ? -0.66 : -0.98],
      [0.17, 0.17, -0.08],
      pick(detail, 0.022, 0.04, 0.09),
      (_x, y, z) => ((hooked ? y < -0.1 : z < -0.72) ? beakTip : beak),
    ),
  );
  eyes(part, [0.155, 0.075, -0.2], 0.052, eye, detail);
  if (detail === 2) return part;
  for (const side of [-1, 1]) {
    // A heavy brow is what makes a bird of prey look so stern.
    if (hooked)
      part.add('gloss', rounded([0.07, 0.045, 0.26], 0.02, detail), {
        at: [side * 0.165, 0.15, -0.2],
        turn: [-0.22, side * 0.3, side * -0.3],
        colour: crown,
      });
    part.add('gloss', new SphereGeometry(0.014, 6, 5), {
      at: [side * (hooked ? 0.085 : 0.075), 0.045, -0.38],
      colour: beakTip,
    });
  }
  if (!crest) return part;
  for (let index = 0; index < 7; index++) {
    const swing = (index - 3) * 0.22;
    part.add('gloss', feather(0.5 - Math.abs(index - 3) * 0.05, 0.13, detail), {
      at: [Math.sin(swing) * 0.16, 0.18 - Math.abs(index - 3) * 0.02, 0.1 + (index % 2) * 0.05],
      turn: [-0.5, swing, 0],
      colour: index % 2 ? face : crown,
    });
    part.add('gloss', feather(0.5 - Math.abs(index - 3) * 0.05, -0.13, detail), {
      at: [Math.sin(swing) * 0.16, 0.17 - Math.abs(index - 3) * 0.02, 0.1 + (index % 2) * 0.05],
      turn: [-0.5, swing, 0],
      colour: index % 2 ? face : crown,
    });
  }
  return part;
}

/** A foot with four claws, hanging from its ankle at the origin and reaching forwards. */
export function talon(leg: string, claw: string, detail: Detail): Part {
  const part = new Part();
  bar(part, 'gloss', [0, 0, 0], [0, -0.34, 0.03], 0.045, leg, detail);
  for (const [turn, long] of [
    [-0.55, 1],
    [0, 1.15],
    [0.55, 1],
    [Math.PI, 0.7],
  ] as const) {
    const [dx, dz] = [-Math.sin(turn) * long, -Math.cos(turn) * long];
    part.add(
      'gloss',
      tube(
        [
          [0, -0.33, 0.03],
          [dx * 0.12, -0.31, dz * 0.12 + 0.03],
          [dx * 0.22, -0.38, dz * 0.22 + 0.03],
        ],
        0.036,
        detail,
      ),
      { colour: leg },
    );
    const at: Point = [dx * 0.22, -0.38, dz * 0.22 + 0.03];
    const end: Point = [dx * 0.25, -0.52, dz * 0.25 + 0.03];
    const { length, ...place } = between(at, end);
    part.add('gloss', new ConeGeometry(0.034, length, pick(detail, 9, 6, 4)), {
      ...place,
      colour: claw,
    });
  }
  return part;
}

/** A spread of tail feathers behind the last car. */
export function tailFan(
  part: Part,
  [x, y, z]: Point,
  { long, wide, count, colours }: { long: number; wide: number; count: number; colours: string[] },
  detail: Detail,
): void {
  const total = pick(detail, count, Math.ceil(count * 0.7), 3);
  for (let index = 0; index < total; index++) {
    const swing = (index / (total - 1) - 0.5) * wide;
    for (const face of [1, -1]) {
      part.add(
        'gloss',
        feather(long * (1 - Math.abs(swing) * 0.18), (face * long * 1.9) / count, detail),
        {
          at: [x, y - Math.abs(swing) * 0.05 - (face < 0 ? 0.012 : 0) + (index % 2) * 0.012, z],
          turn: [0, swing, 0],
          colour: colours[index % colours.length] as string,
          vary: 0.05,
        },
      );
    }
  }
}

/** A whole bird of prey with its wings spread and its feet reaching down to land, facing -Z. */
export function birdOfPrey(
  {
    head,
    plumes,
    ends,
    legs,
  }: {
    readonly head: BirdLook;
    readonly plumes: Plumage['colours'];
    readonly ends: string;
    readonly legs: string;
  },
  detail: Detail,
): Part {
  const part = new Part();
  const body = blend(
    0.2,
    egg([0, 0, 0], [0.27, 0.27, 0.5]),
    egg([0, -0.06, -0.3], [0.25, 0.25, 0.32]),
    limb([0, 0, 0.3], [0, 0.03, 0.75], 0.18, 0.08),
  );
  part.add(
    'matte',
    sculpt(
      body,
      [-0.36, -0.42, -0.72],
      [0.36, 0.36, 0.9],
      pick(detail, 0.05, 0.08, 0.16),
      (_x, y, z) =>
        y < -0.06
          ? Math.sin(z * 34) * Math.cos(_x * 40) > 0.3
            ? head.face
            : head.throat
          : head.crown,
    ),
  );
  part.join(birdHead({ ...head, neck: [0, -0.3, 0.36], material: 'matte' }, detail), {
    at: [0, 0.4, -0.72],
    turn: [-0.3, 0, 0],
  });
  wings(
    part,
    {
      root: [0.16, 0.06, -0.3],
      tip: [1.45, 0.42, -0.16],
      arch: 0.16,
      chord: [0.72, 0.95],
      colours: plumes,
      ends,
      count: 12,
      material: 'matte',
    },
    detail,
  );
  tailFan(part, [0, 0.02, 0.62], { long: 0.95, wide: 1, count: 7, colours: [...plumes] }, detail);
  for (const side of [-1, 1]) {
    part.add('matte', rounded([0.17, 0.34, 0.2], 0.08, detail), {
      at: [side * 0.13, -0.28, -0.04],
      turn: [0.25, 0, 0],
      colour: plumes[1],
    });
    part.join(talon(legs, '#23202a', detail), { at: [side * 0.13, -0.38, -0.08], size: 1.1 });
  }
  return part;
}

/** Things that stand on a platform out of everybody's way, against the fence between the doors. */
export const CORNERS: readonly number[] = [-1.3, -7.3, -10.8, -16.6];

/** A sign along the edge of a roof, over the way in: a board in a frame, with the Coaster's name. */
export function nameBoard(
  part: Part,
  text: string,
  look: {
    /** The middle of the front of the board. */
    readonly at: Point;
    readonly wide: number;
    readonly high?: number;
    readonly board: string;
    readonly frame: string;
    readonly letters: string;
    readonly material?: MaterialName;
    readonly boardMaterial?: MaterialName;
    readonly frameMaterial?: MaterialName;
    readonly arch?: number;
  },
  detail: Detail,
): void {
  const {
    at: [x, y, z],
    wide,
    high = 0.94,
    board,
    frame,
    letters,
    arch,
  } = look;
  const { material = 'glow', boardMaterial = 'gloss', frameMaterial = 'metal' } = look;
  part.add(boardMaterial, rounded([0.12, high, wide], 0.05, detail), {
    at: [x - 0.06, y, z],
    colour: board,
  });
  for (const side of [-1, 1]) {
    part.add(frameMaterial, rounded([0.18, 0.08, wide + 0.12], 0.03, detail), {
      at: [x - 0.05, y + (side * high) / 2, z],
      colour: frame,
    });
    part.add(frameMaterial, rounded([0.18, high + 0.08, 0.08], 0.03, detail), {
      at: [x - 0.05, y, z + (side * wide) / 2],
      colour: frame,
    });
  }
  nameOver(
    part,
    text,
    [x + 0.01, y - high * 0.27, z],
    { high: high * 0.54, colour: letters, material, ...(arch === undefined ? {} : { arch }) },
    detail,
  );
}
