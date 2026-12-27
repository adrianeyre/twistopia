import { CylinderGeometry } from 'three';
import { EAVES, LEFT, LENGTH, MIDDLE, RIGHT, TOP, platform } from '../kit/coaster.ts';
import type { Flat, Point } from '../kit/coaster.ts';
import { ENDS, backWall, drum, eaveGlow, globe, hoop, shelter } from '../kit/coasters.ts';
import { bar, lathe, rounded, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [WHITE, BLUE, DEEP, ORANGE, GLOW] = ['#eef4f5', '#1f7fb8', '#12405e', '#f39a2b', '#8fe0ff'];
/** The flat-topped roof of a power house. */
const RIDGE = EAVES + 0.95;
const LINE: readonly Flat[] = [
  [LEFT - 0.35, EAVES + 0.05],
  [LEFT + 0.55, RIDGE],
  [RIGHT - 0.55, RIDGE],
  [RIGHT + 0.35, EAVES + 0.05],
];

/** One generator: a drum with cooling fins, a glowing band and a cap. */
function generator(part: Part, z: number, detail: Detail): void {
  const sides = pick(detail, 36, 18, 9);
  part.add(
    'gloss',
    lathe(
      [
        [0, 0],
        [1.28, 0],
        [1.28, 0.16],
        [1.1, 0.2],
        [1.1, 0.78],
        [1.2, 0.82],
        [1.2, 0.94],
        [0.95, 1.12],
        [0.45, 1.26],
        [0.42, 1.5],
        [0, 1.54],
      ],
      sides,
    ),
    {
      at: [MIDDLE, RIDGE, z],
      colour: (_x, y) => {
        const up = y > RIDGE ? y - RIDGE : y;
        return up < 0.18 || (up > 0.8 && up < 0.96) ? ORANGE : up > 1.24 ? DEEP : WHITE;
      },
    },
  );
  part.add('glow', new CylinderGeometry(1.12, 1.12, 0.16, sides, 1, true), {
    at: [MIDDLE, RIDGE + 0.5, z],
    colour: GLOW,
  });
  const fins = pick(detail, 20, 10, 0);
  for (let fin = 0; fin < fins; fin++) {
    const angle = (fin / fins) * Math.PI * 2;
    part.box('gloss', [0.16, 0.54, 0.05], {
      at: [MIDDLE + Math.cos(angle) * 1.15, RIDGE + 0.49, z + Math.sin(angle) * 1.15],
      turn: [0, -angle, 0],
      colour: BLUE,
    });
  }
}

/** A hand wheel on a short pipe. */
function valve(part: Part, [x, y, z]: Point, detail: Detail): void {
  part.add('metal', new CylinderGeometry(0.1, 0.1, 0.72, pick(detail, 16, 8, 5)), {
    at: [x, y + 0.36, z],
    colour: BLUE,
  });
  part.add('metal', new CylinderGeometry(0.19, 0.19, 0.06, pick(detail, 18, 9, 5)), {
    at: [x, y + 0.03, z],
    colour: DEEP,
  });
  part.add('metal', globe(detail, 16), { at: [x, y + 0.72, z], size: 0.16, colour: BLUE });
  part.add('gloss', hoop(0.25, 0.032, detail, 26), {
    at: [x - 0.24, y + 0.72, z],
    turn: [0, Math.PI / 2, 0],
    colour: ORANGE,
  });
  for (const angle of [0, Math.PI / 3, (Math.PI * 2) / 3]) {
    const [dy, dz] = [Math.cos(angle) * 0.25, Math.sin(angle) * 0.25];
    bar(
      part,
      'gloss',
      [x - 0.24, y + 0.72 - dy, z - dz],
      [x - 0.24, y + 0.72 + dy, z + dz],
      0.018,
      ORANGE,
      detail,
    );
  }
  bar(part, 'metal', [x - 0.26, y + 0.72, z], [x, y + 0.72, z], 0.03, '#c5ced2', detail);
}

/** A round dial with a needle. It faces +X. */
function dial(part: Part, [x, y, z]: Point, reads: number, detail: Detail): void {
  const face = new Part();
  drum(face, 'metal', [0, 0, 0], 0.3, 0.07, '#c5ced2', detail);
  drum(face, 'glow', [0, 0, 0.035], 0.25, 0.03, '#fdf6dc', detail);
  for (let mark = 0; mark < 7; mark++) {
    const angle = -0.5 + (mark / 6) * (Math.PI + 1);
    face.box('gloss', [0.06, 0.022, 0.014], {
      at: [Math.cos(angle) * 0.2, Math.sin(angle) * 0.2, 0.055],
      turn: [0, 0, angle],
      colour: mark > 4 ? BLUE : mark < 2 ? '#d23a2a' : DEEP,
    });
  }
  const angle = -0.5 + reads * (Math.PI + 1);
  bar(
    face,
    'gloss',
    [0, 0, 0.065],
    [Math.cos(angle) * 0.19, Math.sin(angle) * 0.19, 0.065],
    0.012,
    '#d23a2a',
    detail,
  );
  part.join(face, { at: [x, y, z], turn: [0, Math.PI / 2, 0] });
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#8fa3aa',
      floor: 'slabs',
      deck: '#cfdadd',
      skirt: BLUE,
      skirtMaterial: 'gloss',
      line: ORANGE,
      step: '#aebcc1',
      desk: BLUE,
    },
    detail,
  );
  backWall(
    part,
    { material: 'gloss', colours: [WHITE, '#dfe9ec'], boards: 16, cap: ORANGE },
    detail,
  );
  shelter(
    part,
    {
      line: LINE,
      roof: {
        material: 'gloss',
        colour: WHITE,
        stripes: [WHITE, WHITE, WHITE, BLUE],
        tile: 0.9,
        rows: 0.06,
      },
      post: { material: 'metal', colour: WHITE, thick: 0.17 },
      gable: { material: 'gloss', colour: BLUE },
      trim: ORANGE,
      lights: false,
      count: 6,
    },
    detail,
  );
  eaveGlow(part, LINE, GLOW, detail);
  for (const z of [-3.4, -9, -14.6]) generator(part, z, detail);
  // A pipe joins the three generators, with a flange at every joint.
  for (const x of [MIDDLE - 1.55, MIDDLE + 1.55]) {
    part.add('gloss', new CylinderGeometry(0.24, 0.24, 14.6, pick(detail, 18, 10, 6)), {
      at: [x, RIDGE + 0.32, -9],
      turn: [Math.PI / 2, 0, 0],
      colour: BLUE,
    });
    for (const z of [-1.7, -16.3]) {
      part.add('gloss', globe(detail, 16), {
        at: [x, RIDGE + 0.32, z],
        size: 0.25,
        colour: ORANGE,
      });
    }
    if (detail === 2) continue;
    for (let index = 0; index < 8; index++) {
      drum(part, 'metal', [x, RIDGE + 0.32, -2.2 - index * 1.94], 0.32, 0.1, '#c5ced2', detail);
    }
    for (const z of [-3.4, -9, -14.6]) {
      bar(
        part,
        'gloss',
        [x, RIDGE + 0.32, z],
        [MIDDLE + Math.sign(x - MIDDLE), RIDGE + 0.32, z],
        0.18,
        BLUE,
        detail,
      );
    }
  }
  // Each end has a round window, like the eye of a turbine.
  for (const [z, facing] of ENDS) {
    const eye = new Part();
    drum(eye, 'gloss', [0, 0, 0], 0.98, 0.14, WHITE, detail);
    drum(eye, 'glow', [0, 0, 0.05], 0.84, 0.08, GLOW, detail);
    const blades = pick(detail, 9, 9, 5);
    for (let blade = 0; blade < blades; blade++) {
      const angle = (blade / blades) * Math.PI * 2;
      eye.add(
        'gloss',
        tube(
          [0.2, 0.42, 0.64, 0.85].map((out, index): Point => {
            const bend = angle + index * 0.2;
            return [Math.cos(bend) * out, Math.sin(bend) * out, 0.1];
          }),
          0.055,
          detail,
        ),
        { colour: DEEP },
      );
    }
    drum(eye, 'gloss', [0, 0, 0.12], 0.24, 0.14, ORANGE, detail, 0.24);
    part.join(eye, {
      at: [MIDDLE, EAVES + 0.72, z + facing * 0.1],
      turn: [0, facing > 0 ? 0 : Math.PI, 0],
    });
  }
  if (detail === 2) return part;
  for (let index = 0; index < 6; index++) {
    const z = -1.5 - index * 3;
    part.add('gloss', rounded([0.34, 0.12, 1.5], 0.05, detail), {
      at: [2.5, EAVES + 0.12, z],
      colour: DEEP,
    });
    part.add('glow', rounded([0.24, 0.08, 1.4], 0.03, detail), {
      at: [2.5, EAVES + 0.05, z],
      colour: '#e6f8ff',
    });
    for (const end of [-0.5, 0.5]) {
      bar(part, 'metal', [2.5, EAVES + 0.15, z + end], [2.5, RIDGE, z + end], 0.016, DEEP, detail);
    }
  }
  [0.35, 0.6, 0.82, 0.5, 0.7].forEach((reads, index) =>
    dial(part, [LEFT + 0.08, 0.66, -2.2 - index * 3.4], reads, detail),
  );
  for (const z of [-7.3, -9, -10.7]) valve(part, [3.92, TOP, z], detail);
  bar(part, 'metal', [3.92, TOP + 0.3, -7.3], [3.92, TOP + 0.3, -10.7], 0.07, BLUE, detail);
  for (const z of [-1.2, -16.8]) valve(part, [3.86, TOP, z], detail);
  part.add('gloss', rounded([0.05, 0.12, LENGTH - 0.8], 0.02, detail), {
    at: [LEFT + 0.05, 0.26, -LENGTH / 2],
    colour: BLUE,
  });
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.5,
} satisfies ModelSource;
