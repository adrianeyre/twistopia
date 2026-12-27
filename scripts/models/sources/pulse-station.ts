import {
  EAVES,
  LEFT,
  LENGTH,
  MIDDLE,
  RIGHT,
  TOP,
  bays,
  block,
  platform,
  roof,
} from '../kit/coaster.ts';
import type { Flat, Point } from '../kit/coaster.ts';
import { ENDS, backWall, drum, eaveGlow, wire } from '../kit/coasters.ts';
import { bar, rounded, tube } from '../kit/fairground.ts';
import { lettering } from '../kit/letters.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [BLACK, PLUM, PINK, CYAN, CHROME] = ['#1d1829', '#3b3152', '#ff2e88', '#45e6ff', '#b9bdd0'];
/** The line that a heartbeat draws, across the front of the building. */
const LINE: readonly Flat[] = [
  [LEFT - 0.35, EAVES + 0.12],
  [LEFT + 0.9, EAVES + 0.12],
  [LEFT + 1.4, EAVES + 0.62],
  [LEFT + 1.9, EAVES + 0.12],
  [LEFT + 2.35, EAVES + 0.12],
  [MIDDLE + 0.35, EAVES + 1.75],
  [MIDDLE + 1.0, EAVES + 0.12],
  [RIGHT - 1.05, EAVES + 0.12],
  [RIGHT - 0.7, EAVES + 0.45],
  [RIGHT - 0.35, EAVES + 0.12],
  [RIGHT + 0.4, EAVES + 0.12],
];
const heart = (size: number, [x, y, z]: Point, count: number): Point[] =>
  Array.from({ length: count }, (_, index): Point => {
    const t = (index / (count - 1)) * Math.PI * 2;
    const up = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    return [x + Math.sin(t) ** 3 * 16 * size, y + up * size, z];
  });

/** A loudspeaker that faces the platform. */
function speaker(part: Part, [x, y, z]: Point, high: number, detail: Detail): void {
  const box = new Part();
  box.add('gloss', rounded([0.72, high, 0.5], 0.05, detail), {
    at: [0, high / 2, 0],
    colour: BLACK,
  });
  const cones = Math.round(high / 0.62);
  for (let cone = 0; cone < cones; cone++) {
    const at = (cone + 0.5) * (high / cones);
    drum(box, 'metal', [0, at, 0.26], 0.25, 0.04, CHROME, detail);
    drum(box, 'gloss', [0, at, 0.275], 0.215, 0.04, PLUM, detail);
    drum(box, 'glow', [0, at, 0.3], 0.085, 0.03, cone % 2 ? CYAN : PINK, detail);
  }
  part.join(box, { at: [x, y, z], turn: [0, -Math.PI / 2, 0] });
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#57516a',
      floor: 'slabs',
      deck: '#4b435f',
      skirt: BLACK,
      skirtMaterial: 'gloss',
      line: PINK,
      step: '#6a6282',
      desk: PLUM,
    },
    detail,
  );
  backWall(part, { material: 'gloss', colours: [BLACK, '#241e33'], boards: 18, cap: PLUM }, detail);
  for (const z of bays(5)) {
    // Black frames, with a strip of light up the inside of each one.
    for (const x of [LEFT, RIGHT - 0.1]) {
      const inward = x === LEFT ? 1 : -1;
      part.add('gloss', rounded([0.2, EAVES, 0.3], 0.04, detail), {
        at: [x, EAVES / 2 + 0.08, z],
        colour: BLACK,
      });
      part.add('glow', rounded([0.03, EAVES - 1.5, 0.08], 0.01, detail), {
        at: [x + inward * 0.11, EAVES / 2 + 0.7, z],
        colour: x === LEFT ? CYAN : PINK,
      });
    }
    part.add('gloss', rounded([RIGHT - LEFT, 0.22, 0.3], 0.04, detail), {
      at: [MIDDLE - 0.05, EAVES + 0.02, z],
      colour: BLACK,
    });
  }
  roof(
    part,
    {
      line: LINE,
      material: 'gloss',
      colour: BLACK,
      stripes: [BLACK, BLACK, '#2a2340'],
      tile: 1.2,
      rows: 0.1,
    },
    detail,
  );
  eaveGlow(part, LINE, PINK, detail);
  for (const [z, facing] of ENDS) {
    const out = z + facing * 0.16;
    // The beat, twice: a thick line of light, and a thinner one that follows it.
    LINE.slice(1).forEach(([x, y], index) => {
      const [x0, y0] = LINE[index] as Flat;
      bar(part, 'glow', [x0, y0 + 0.05, out], [x, y + 0.05, out], 0.07, PINK, detail);
      if (detail < 2) {
        bar(part, 'glow', [x0, y0 - 0.16, out], [x, y - 0.16, out], 0.025, CYAN, detail);
      }
    });
    const at: Point = [LEFT + 0.55, EAVES + 1.1, out];
    part.add('glow', wire(heart(0.036, at, pick(detail, 34, 18, 9)), 0.055, detail), {
      colour: PINK,
    });
    if (detail < 2) {
      part.add('glow', wire(heart(0.022, at, 22), 0.026, detail), { colour: '#ff8fc6' });
      bar(part, 'metal', [at[0], EAVES + 0.12, z], [at[0], EAVES + 0.56, z], 0.04, CHROME, detail);
      part.join(
        lettering('PULSE', { high: 0.48, colour: '#ffffff', material: 'glow', deep: 0.06 }, detail),
        {
          at: [RIGHT - 0.8, EAVES + 0.68, out - facing * 0.02],
          turn: [0, facing > 0 ? 0 : Math.PI, 0],
          size: 0.92,
        },
      );
      bar(
        part,
        'metal',
        [RIGHT - 1.4, EAVES + 0.1, z],
        [RIGHT - 1.4, EAVES + 0.72, z],
        0.03,
        CHROME,
        detail,
      );
      bar(
        part,
        'metal',
        [RIGHT - 0.2, EAVES + 0.1, z],
        [RIGHT - 0.2, EAVES + 0.72, z],
        0.03,
        CHROME,
        detail,
      );
    }
  }
  // Bars of light behind the train rise and fall like a tune.
  const bars = pick(detail, 58, 29, 0);
  for (let index = 0; index < bars; index++) {
    const share = (index + 0.5) / bars;
    const level = 0.3 + 0.55 * Math.abs(Math.sin(share * 19) * Math.sin(share * 7 + 0.6));
    part.box('glow', [0.05, level, (LENGTH / bars) * 0.55], {
      at: [LEFT + 0.06, 0.22 + level / 2, -share * LENGTH],
      colour: level > 0.66 ? PINK : level > 0.46 ? '#a44bff' : CYAN,
    });
  }
  if (detail === 2) return part;
  // Tubes of light hang over the platform in a zigzag.
  const zigzag = Array.from({ length: 13 }, (_, index): Point => [
    index % 2 ? 3.1 : 1.95,
    EAVES - 0.22,
    -0.8 - index * 1.36,
  ]);
  zigzag.slice(1).forEach((to, index) => {
    bar(part, 'glow', zigzag[index] as Point, to, 0.04, index % 3 ? '#fff0f8' : PINK, detail);
  });
  speaker(part, [3.95, TOP, -0.95], 1.9, detail);
  speaker(part, [3.95, TOP, -1.75], 1.25, detail);
  speaker(part, [3.95, TOP, -7.2], 1.9, detail);
  speaker(part, [3.95, TOP, -10.9], 1.9, detail);
  speaker(part, [3.95, TOP, -16.25], 1.25, detail);
  speaker(part, [3.95, TOP, -17.05], 1.9, detail);
  // A soft bench for each bay between the doors.
  for (const z of [-2.75, -8.1, -11.85]) {
    part.add('gloss', rounded([0.46, 0.4, 0.86], 0.09, detail), {
      at: [3.95, TOP + 0.2, z],
      colour: PLUM,
    });
    block(part, 'glow', [0.02, 0.05, 0.76], [3.71, TOP + 0.08, z], CYAN, detail);
  }
  part.add(
    'metal',
    tube(
      [
        [MIDDLE + 0.35, EAVES + 1.76, 0.1],
        [MIDDLE + 0.35, EAVES + 1.78, -LENGTH / 2],
        [MIDDLE + 0.35, EAVES + 1.76, -LENGTH - 0.1],
      ],
      0.05,
      detail,
    ),
    { colour: PINK },
  );
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.5,
} satisfies ModelSource;
