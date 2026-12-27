import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from 'three';
import type { BufferGeometry } from 'three';
import { PAINT, rounded, sheet, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource, Parts, Placing } from '../kit/part.ts';
import { ball, blend, carve, egg, limb, mirrored, sculpt, slab } from '../kit/sculpt.ts';
import type { Form } from '../kit/sculpt.ts';
import { shade } from '../kit/shade.ts';
import type { MaterialName } from '../../../src/rendering/material-names.ts';

/**
 * One body in pieces. Each piece turns about its own origin, which is the joint that it hangs from,
 * and `src/rendering/people/skeleton.ts` puts the pieces together. People face -Z.
 *
 * `skin` is coloured with each person's skin, and `cloth` and `matte` with their clothes or hair,
 * so those are modelled in white. Every other surface keeps the colour given here.
 */
const WHITE = '#ffffff';
type Point = [number, number, number];

function build(detail: Detail): Parts {
  if (detail === 2) return simple();
  const cell = pick(detail, 0.017, 0.03, 1);
  const parts: Parts = {};
  const shape = (
    part: Part,
    material: MaterialName,
    form: Form,
    low: Point,
    high: Point,
    colour: (x: number, y: number, z: number) => string = () => WHITE,
    fine = 1,
  ) => part.add(material, sculpt(form, low, high, cell * fine, colour));

  // Hips, measured from the middle of the pelvis.
  const hips = (parts['hips'] = new Part());
  shape(
    hips,
    'cloth',
    blend(
      0.05,
      egg([0, 0.02, 0.01], [0.155, 0.12, 0.115]),
      mirrored(egg([0.08, -0.04, 0], [0.09, 0.1, 0.1])),
    ),
    [-0.2, -0.17, -0.16],
    [0.2, 0.17, 0.16],
  );
  if (detail < 2) {
    hips.add('gloss', new TorusGeometry(0.131, 0.014, 6, pick(detail, 26, 12, 6)), {
      at: [0, 0.095, 0.006],
      turn: [Math.PI / 2, 0, 0],
      size: [1.13, 0.86, 1.4],
      colour: '#3a2a20',
    });
  }

  // The chest, from the waist up to the neck.
  const chest = (parts['chest'] = new Part());
  const shirt = blend(
    0.06,
    egg([0, 0.05, 0], [0.145, 0.13, 0.105]),
    egg([0, 0.25, -0.005], [0.172, 0.19, 0.122]),
    mirrored(ball([0.155, 0.36, 0.005], 0.062)),
    limb([0, 0.38, 0], [0, 0.42, 0], 0.07),
  );
  shape(chest, 'cloth', shirt, [-0.25, -0.12, -0.17], [0.25, 0.5, 0.17]);
  shape(
    chest,
    'skin',
    limb([0, 0.4, 0], [0, 0.5, -0.005], 0.052, 0.048),
    [-0.08, 0.32, -0.08],
    [0.08, 0.57, 0.08],
  );
  if (detail === 0) {
    chest.add('cloth', new TorusGeometry(0.062, 0.014, 8, 24), {
      at: [0, 0.435, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: '#e8e4dc',
    });
  }

  // The head, measured from the top of the neck.
  const head = (parts['head'] = new Part());
  const face = carve(
    0.012,
    blend(
      0.035,
      egg([0, 0.135, 0.005], [0.098, 0.115, 0.108]),
      egg([0, 0.07, -0.03], [0.07, 0.065, 0.072]),
      egg([0, 0.098, -0.108], [0.015, 0.02, 0.02]),
      mirrored(egg([0.1, 0.115, 0.012], [0.015, 0.03, 0.02])),
    ),
    mirrored(ball([0.04, 0.128, -0.118], 0.018)),
  );
  shape(head, 'skin', face, [-0.13, -0.02, -0.15], [0.13, 0.27, 0.13], undefined, 0.62);
  head.add(
    'gloss',
    tube(
      [
        [-0.027, 0.066, -0.0975],
        [0, 0.0565, -0.1035],
        [0.027, 0.066, -0.0975],
      ],
      0.0036,
      detail,
    ),
    { colour: '#a4514b' },
  );
  if (detail < 2) {
    for (const side of [-1, 1]) {
      head.add(
        'gloss',
        new SphereGeometry(0.0145, pick(detail, 14, 7, 4), pick(detail, 10, 5, 3)),
        { at: [side * 0.04, 0.128, -0.096], colour: '#fbf8f2' },
      );
      head.add('gloss', new SphereGeometry(0.009, pick(detail, 12, 6, 4), pick(detail, 8, 5, 3)), {
        at: [side * 0.0395, 0.128, -0.103],
        colour: '#33241b',
      });
      if (detail === 0) {
        head.add(
          'gloss',
          tube(
            [
              [side * 0.022, 0.156, -0.106],
              [side * 0.042, 0.162, -0.102],
              [side * 0.062, 0.155, -0.09],
            ],
            0.0038,
            1,
          ),
          { colour: '#4a3527' },
        );
      }
    }
  }

  // Arms hang down from the shoulder, and forearms from the elbow.
  const upperArm = (parts['upper-arm'] = new Part());
  shape(
    upperArm,
    'skin',
    limb([0, -0.05, 0], [0, -0.265, 0], 0.041, 0.036),
    [-0.07, -0.33, -0.07],
    [0.07, 0.03, 0.07],
  );
  shape(
    upperArm,
    'cloth',
    limb([0, 0, 0], [0, -0.13, 0], 0.058, 0.055),
    [-0.09, -0.21, -0.09],
    [0.09, 0.08, 0.09],
  );
  const sleeve = (parts['long-sleeve'] = new Part());
  shape(
    sleeve,
    'cloth',
    limb([0, -0.1, 0], [0, -0.265, 0], 0.056, 0.048),
    [-0.09, -0.34, -0.09],
    [0.09, -0.01, 0.09],
  );
  const forearm = (parts['forearm'] = new Part());
  shape(
    forearm,
    'skin',
    blend(
      0.014,
      limb([0, 0, 0], [0, -0.22, 0], 0.037, 0.026),
      slab([0, -0.275, -0.002], [0.017, 0.042, 0.034], 0.015),
      limb([0, -0.25, -0.03], [0, -0.285, -0.055], 0.012, 0.01),
      ...(detail === 0
        ? [-0.026, -0.009, 0.008, 0.024].map((z) =>
            limb([0, -0.31, z], [-0.006, -0.36 + Math.abs(z) * 0.5, z], 0.0095, 0.008),
          )
        : [slab([0, -0.33, 0], [0.012, 0.035, 0.032], 0.011)]),
    ),
    [-0.06, -0.39, -0.085],
    [0.06, 0.06, 0.06],
    () => WHITE,
    0.7,
  );
  const cuff = (parts['long-cuff'] = new Part());
  shape(
    cuff,
    'cloth',
    limb([0, 0, 0], [0, -0.19, 0], 0.046, 0.038),
    [-0.08, -0.25, -0.08],
    [0.08, 0.07, 0.08],
  );

  // Legs, in the same way.
  const thigh = (parts['thigh'] = new Part());
  shape(
    thigh,
    'cloth',
    limb([0, 0, 0], [0, -0.41, 0], 0.082, 0.06),
    [-0.11, -0.5, -0.11],
    [0.11, 0.1, 0.11],
  );
  const shin = (parts['shin'] = new Part());
  shape(
    shin,
    'cloth',
    limb([0, 0, 0], [0, -0.36, 0.005], 0.061, 0.052),
    [-0.09, -0.44, -0.09],
    [0.09, 0.08, 0.09],
  );
  const bareThigh = (parts['bare-thigh'] = new Part());
  shape(
    bareThigh,
    'cloth',
    limb([0, 0, 0], [0, -0.25, 0], 0.088, 0.082),
    [-0.12, -0.36, -0.12],
    [0.12, 0.11, 0.12],
  );
  shape(
    bareThigh,
    'skin',
    limb([0, -0.2, 0], [0, -0.41, 0], 0.066, 0.052),
    [-0.09, -0.48, -0.09],
    [0.09, -0.1, 0.09],
  );
  const bareShin = (parts['bare-shin'] = new Part());
  shape(
    bareShin,
    'skin',
    blend(
      0.03,
      limb([0, 0, 0], [0, -0.38, 0.004], 0.051, 0.032),
      egg([0, -0.13, 0.02], [0.045, 0.1, 0.045]),
    ),
    [-0.09, -0.44, -0.09],
    [0.09, 0.08, 0.09],
  );

  // Shoes, measured from the ankle. The sole is 0.08 below it.
  const foot = (parts['foot'] = new Part());
  shape(
    foot,
    'matte',
    carve(
      0.01,
      blend(
        0.035,
        limb([0, 0.01, 0.01], [0, -0.03, 0.005], 0.045, 0.045),
        limb([0, -0.038, 0.035], [0, -0.045, -0.115], 0.044, 0.04),
      ),
      slab([0, -0.13, -0.04], [0.2, 0.06, 0.3], 0.005),
    ),
    [-0.07, -0.1, -0.18],
    [0.07, 0.07, 0.1],
  );
  foot.add('gloss', rounded([0.092, 0.022, 0.235], 0.01, detail), {
    at: [0, -0.069, -0.042],
    colour: '#f4f0e6',
  });

  // Hair and extras. Each person wears a few of these.
  const scalp = egg([0, 0.142, 0.012], [0.107, 0.12, 0.116]);
  const cutFace = slab([0, 0.06, -0.12], [0.085, 0.105, 0.085], 0.05);
  const neckline = slab([0, -0.04, 0], [0.2, 0.09, 0.2], 0.01);
  const hair = (name: string, form: Form, low: Point, high: Point) => {
    parts[name] = new Part();
    shape(parts[name], 'matte', form, low, high, () => WHITE, 0.9);
  };
  hair(
    'hair-short',
    carve(
      0.02,
      blend(0.02, scalp, limb([-0.05, 0.235, -0.065], [0.05, 0.24, -0.07], 0.03)),
      cutFace,
      neckline,
    ),
    [-0.14, 0, -0.16],
    [0.14, 0.3, 0.16],
  );
  hair(
    'hair-long',
    carve(
      0.02,
      blend(
        0.04,
        scalp,
        mirrored(limb([0.082, 0.13, 0.03], [0.09, -0.07, 0.03], 0.042, 0.03)),
        slab([0, 0.0, 0.085], [0.09, 0.14, 0.035], 0.035),
      ),
      cutFace,
    ),
    [-0.16, -0.18, -0.16],
    [0.16, 0.3, 0.18],
  );
  hair(
    'hair-tail',
    blend(
      0.02,
      carve(0.02, scalp, cutFace, neckline),
      ball([0, 0.2, 0.125], 0.034),
      limb([0, 0.19, 0.15], [0, 0.0, 0.165], 0.036, 0.014),
    ),
    [-0.14, -0.04, -0.14],
    [0.14, 0.3, 0.22],
  );
  hair(
    'hair-curly',
    carve(
      0.015,
      blend(
        0.018,
        scalp,
        ...Array.from({ length: 34 }, (_, index) => {
          const height = 1 - (index + 0.5) / 26;
          const flat = Math.sqrt(Math.max(0, 1 - height * height));
          const angle = index * 2.39996;
          return ball(
            [
              Math.sin(angle) * flat * 0.112,
              0.15 + height * 0.118,
              0.018 + Math.cos(angle) * flat * 0.112,
            ],
            0.036,
          );
        }),
      ),
      cutFace,
      neckline,
    ),
    [-0.18, -0.02, -0.18],
    [0.18, 0.33, 0.2],
  );

  const cap = (parts['cap'] = new Part());
  shape(
    cap,
    'cloth',
    carve(
      0.006,
      blend(
        0.008,
        egg([0, 0.155, 0.01], [0.114, 0.112, 0.121]),
        egg([0, 0.172, -0.145], [0.075, 0.009, 0.075]),
      ),
      slab([0, 0.06, 0.03], [0.2, 0.1, 0.16], 0.01),
    ),
    [-0.14, 0.12, -0.24],
    [0.14, 0.29, 0.15],
  );
  if (detail === 0)
    cap.add('cloth', new SphereGeometry(0.012, 10, 8), { at: [0, 0.266, 0.01], colour: '#eeeae2' });

  const glasses = (parts['glasses'] = new Part());
  if (detail < 2) {
    for (const side of [-1, 1]) {
      glasses.add('gloss', new TorusGeometry(0.0245, 0.0034, 6, pick(detail, 22, 10, 6)), {
        at: [side * 0.04, 0.128, -0.121],
        colour: '#2b2320',
      });
      glasses.add(
        'gloss',
        tube(
          [
            [side * 0.064, 0.132, -0.118],
            [side * 0.105, 0.135, -0.05],
            [side * 0.108, 0.128, 0.015],
          ],
          0.003,
          1,
        ),
        { colour: '#2b2320' },
      );
    }
    glasses.add(
      'gloss',
      tube(
        [
          [-0.016, 0.131, -0.123],
          [0, 0.135, -0.126],
          [0.016, 0.131, -0.123],
        ],
        0.003,
        1,
      ),
      { colour: '#2b2320' },
    );
  }

  const skirt = (parts['skirt'] = new Part());
  const pleats = pick(detail, 48, 22, 9);
  skirt.add('cloth', new CylinderGeometry(0.14, 0.23, 0.36, pleats, pick(detail, 3, 1, 1), true), {
    at: [0, -0.1, 0],
    size: [1.05, 1, 0.9],
  });
  const flared = [...(skirt.shapes.get('cloth') ?? [])][0]?.getAttribute('position');
  for (let index = 0; flared && index < flared.count; index++) {
    const [x, y, z] = [flared.getX(index), flared.getY(index), flared.getZ(index)];
    const wave = 1 + Math.sin(Math.atan2(z, x) * 9) * 0.05 * Math.max(0, (0.08 - y) / 0.36);
    flared.setXYZ(index, x * wave, y, z * wave);
  }

  const backpack = (parts['backpack'] = new Part());
  shape(
    backpack,
    'cloth',
    blend(
      0.03,
      slab([0, 0.24, 0.17], [0.125, 0.16, 0.065], 0.05),
      slab([0, 0.17, 0.235], [0.095, 0.075, 0.03], 0.025),
    ),
    [-0.16, 0.04, 0.08],
    [0.16, 0.44, 0.29],
  );
  if (detail < 2) {
    for (const side of [-1, 1]) {
      backpack.add(
        'cloth',
        tube(
          [
            [side * 0.09, 0.39, 0.12],
            [side * 0.1, 0.43, 0],
            [side * 0.1, 0.33, -0.12],
            [side * 0.1, 0.16, -0.09],
            [side * 0.11, 0.1, 0.1],
          ],
          0.014,
          detail,
        ),
        { colour: '#c9c4ba' },
      );
    }
  }

  // The mat for the Helter Skelter, under someone who is sitting.
  const mat = (parts['mat'] = new Part());
  mat.add('cloth', sheetMat(detail), { colour: '#b98d5a' });
  if (detail < 2) {
    for (const side of [-1, 1]) {
      mat.add(
        'gloss',
        tube(
          [
            [side * 0.2, 0.03, -0.46],
            [side * 0.2, 0.13, -0.42],
            [side * 0.2, 0.03, -0.34],
          ],
          0.012,
          detail,
        ),
        { colour: PAINT.blue },
      );
    }
  }
  return parts;
}

/** From far away a person is a handful of plain shapes. */
function simple(): Parts {
  const parts: Parts = {};
  const tube6 = (top: number, bottom: number, length: number) =>
    new CylinderGeometry(top, bottom, length, 5, 1, true).translate(0, -length / 2, 0);
  const add = (
    name: string,
    material: MaterialName,
    geometry: BufferGeometry,
    placing: Placing = {},
  ) => {
    const part = (parts[name] ??= new Part());
    part.add(material, geometry, { colour: WHITE, ...placing });
  };
  add('hips', 'cloth', new SphereGeometry(0.15, 7, 4), { size: [1, 0.8, 0.8] });
  add('chest', 'cloth', new CylinderGeometry(0.17, 0.135, 0.46, 7, 1), {
    at: [0, 0.19, 0],
    size: [1.12, 1, 0.72],
  });
  add('chest', 'skin', new CylinderGeometry(0.05, 0.05, 0.14, 5, 1, true), { at: [0, 0.46, 0] });
  add('head', 'skin', new SphereGeometry(0.108, 7, 5), { at: [0, 0.12, 0], size: [0.95, 1.12, 1] });
  add('upper-arm', 'cloth', tube6(0.062, 0.05, 0.2));
  add('upper-arm', 'skin', tube6(0.04, 0.038, 0.27));
  add('long-sleeve', 'cloth', tube6(0.058, 0.048, 0.28));
  add('forearm', 'skin', tube6(0.038, 0.03, 0.34));
  add('long-cuff', 'cloth', tube6(0.047, 0.04, 0.23));
  add('thigh', 'cloth', tube6(0.086, 0.06, 0.42));
  add('shin', 'cloth', tube6(0.062, 0.05, 0.37));
  add('bare-thigh', 'cloth', tube6(0.094, 0.08, 0.3));
  add('bare-thigh', 'skin', tube6(0.06, 0.052, 0.42));
  add('bare-shin', 'skin', tube6(0.052, 0.034, 0.38));
  add('foot', 'matte', new BoxGeometry(0.085, 0.09, 0.24), { at: [0, -0.035, -0.04] });
  add('hair-short', 'matte', new SphereGeometry(0.118, 7, 4, 0, Math.PI * 2, 0, 1.7), {
    at: [0, 0.145, 0.018],
    turn: [0.3, 0, 0],
  });
  add('hair-long', 'matte', new SphereGeometry(0.122, 7, 4, 0, Math.PI * 2, 0, 1.7), {
    at: [0, 0.145, 0.018],
    turn: [0.35, 0, 0],
  });
  add('hair-long', 'matte', new BoxGeometry(0.2, 0.26, 0.07), { at: [0, 0.03, 0.09] });
  add('hair-tail', 'matte', new SphereGeometry(0.118, 7, 4, 0, Math.PI * 2, 0, 1.7), {
    at: [0, 0.145, 0.018],
    turn: [0.3, 0, 0],
  });
  add('hair-tail', 'matte', new BoxGeometry(0.05, 0.2, 0.05), { at: [0, 0.1, 0.15] });
  add('hair-curly', 'matte', new SphereGeometry(0.145, 7, 5), { at: [0, 0.175, 0.03] });
  add('cap', 'cloth', new SphereGeometry(0.122, 7, 3, 0, Math.PI * 2, 0, 1.5), {
    at: [0, 0.15, 0.01],
  });
  add('cap', 'cloth', new BoxGeometry(0.15, 0.015, 0.12), { at: [0, 0.17, -0.15] });
  add('skirt', 'cloth', new CylinderGeometry(0.14, 0.23, 0.36, 8, 1, true), { at: [0, -0.1, 0] });
  add('backpack', 'cloth', new BoxGeometry(0.24, 0.3, 0.13), { at: [0, 0.24, 0.17] });
  add('mat', 'cloth', sheetMat(2), { colour: '#b98d5a' });
  return parts;
}

const sheetMat = (detail: Detail) =>
  rounded([0.6, 0.03, 1.15], 0.012, detail).translate(0, 0, -0.2);

/**
 * What people who work in the park wear: a hard hat on the head joint, and a vest on the
 * chest joint. The hat keeps these colours. The vest is white, so that it can be coloured like
 * other clothes, but its bands stay silver. The rest of what staff wear is in the `costume` models.
 */
function uniforms(detail: Detail): Parts {
  const parts = { 'hard-hat': new Part(), tabard: new Part() };
  hardHat(parts['hard-hat'], detail);
  tabard(parts.tabard, detail);
  return parts;
}

const HAT = '#f7b916';
function hardHat(part: Part, detail: Detail): void {
  const [y, z] = [0.166, 0.002];
  if (detail === 2) {
    part.add('gloss', new SphereGeometry(0.146, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2), {
      at: [0, y, z],
      size: [1, 1.05, 1.08],
      colour: HAT,
    });
    part.add('gloss', new CylinderGeometry(0.168, 0.168, 0.012, 8), {
      at: [0, y, -0.012],
      size: [0.98, 1, 1.18],
      colour: HAT,
    });
    return;
  }
  const dome = egg([0, y, z], [0.142, 0.15, 0.158]);
  // Three soft ridges, from front to back.
  const ridge = (x: number, middle: number) => Math.exp(-(((x - middle) / 0.012) ** 2));
  const ridged: Form = (px, py, pz) =>
    dome(px, py, pz) - 0.011 * ridge(px, 0) - 0.007 * ridge(Math.abs(px), 0.05);
  const shell = carve(
    0.004,
    blend(
      0.012,
      ridged,
      // The brim, which is longer at the front.
      egg([0, y, 0.002], [0.167, 0.012, 0.181]),
      egg([0, y + 0.001, -0.1], [0.12, 0.012, 0.13]),
    ),
    slab([0, y - 0.054, 0], [0.3, 0.05, 0.4], 0.001),
  );
  part.add(
    'gloss',
    sculpt(
      shell,
      [-0.19, 0.14, -0.25],
      [0.19, 0.35, 0.2],
      pick(detail, 0.0145, 0.025, 1),
      () => HAT,
    ),
  );
  part.add('gloss', new CylinderGeometry(0.024, 0.024, 0.012, pick(detail, 20, 8, 0)), {
    at: [0, y + 0.06, -0.157],
    turn: [Math.PI / 2 + 0.42, 0, 0],
    colour: '#fbf6ea',
  });
  part.add('gloss', new CylinderGeometry(0.016, 0.016, 0.012, pick(detail, 16, 6, 0)), {
    at: [0, y + 0.0605, -0.1595],
    turn: [Math.PI / 2 + 0.42, 0, 0],
    colour: '#c8322a',
  });
}

const SILVER = '#dfe6ea';
function tabard(part: Part, detail: Detail): void {
  const bands = [0.085, 0.215] as const;
  if (detail === 2) {
    part.add('cloth', new CylinderGeometry(0.186, 0.162, 0.46, 8, 1, true), {
      at: [0, 0.175, 0],
      size: [1.1, 1, 0.78],
      colour: WHITE,
    });
    for (const y of bands) {
      const radius = 0.167 + ((y + 0.055) / 0.46) * 0.024;
      part.add('gloss', new CylinderGeometry(radius + 0.002, radius, 0.04, 8, 1, true), {
        at: [0, y, 0],
        size: [1.1, 1, 0.78],
        colour: SILVER,
      });
    }
    return;
  }
  // The shirt's own shape, a little larger, and hanging straight over the belt.
  const cloth = blend(
    0.05,
    egg([0, 0.25, -0.005], [0.19, 0.206, 0.14]),
    mirrored(ball([0.15, 0.356, 0.005], 0.073)),
    egg([0, 0.02, 0.002], [0.186, 0.24, 0.146]),
    limb([0, 0.37, 0], [0, 0.415, 0], 0.084),
  );
  // Round the back of the neck, with a point at the front.
  const collar = blend(0.03, limb([0, 0.46, 0], [0, 0.6, 0], 0.094), (x, y, z) =>
    Math.max((Math.abs(x) - Math.max(0, (y - 0.29) * 0.52)) * 0.88, z + 0.02),
  );
  const hem = -0.07;
  const vest = carve(
    0.004,
    cloth,
    slab([0, hem - 0.2, 0], [0.4, 0.2, 0.4], 0.004),
    collar,
    // The armholes.
    mirrored(limb([0.24, 0.33, 0], [0.3, 0.33, 0], 0.074)),
  );
  part.add(
    'cloth',
    sculpt(
      vest,
      [-0.26, -0.11, -0.2],
      [0.26, 0.48, 0.2],
      pick(detail, 0.021, 0.036, 1),
      () => WHITE,
    ),
  );
  /** The point on the vest at a height, in one direction from the middle. */
  const skin = (angle: number, y: number, out: number): Point => {
    const [x, z] = [Math.sin(angle), -Math.cos(angle)];
    let far = 0.32;
    while (far > 0.05 && cloth(x * far, y, z * far) > 0) far -= 0.0008;
    return [x * (far + out), y, z * (far + out)];
  };
  const around = pick(detail, 36, 18, 8);
  for (const y of bands) {
    const lift = pick(detail, 0.0035, 0.006, 0);
    const profile = [
      [-0.021, -0.004],
      [-0.019, lift],
      [0.019, lift],
      [0.021, -0.004],
    ] as const;
    part.add(
      'gloss',
      sheet(
        around,
        3,
        (u, v) => {
          const [up, out] = profile[Math.round(v * 3)] as readonly [number, number];
          return skin(u * Math.PI * 2, y + up, out);
        },
        true,
      ),
      { colour: SILVER },
    );
  }
  // A binding sewn round the neck and the hem.
  const round = <T>(count: number, make: (angle: number) => T): T[] =>
    Array.from({ length: count }, (_, index) => make((index / count) * Math.PI * 2));
  const neck = round(pick(detail, 26, 14, 0), (angle): Point => {
    const place = (far: number): Point => {
      const [x, z] = [Math.sin(angle) * far, -Math.cos(angle) * far];
      let y = 0.5;
      while (y > 0.2 && cloth(x, y, z) > 0) y -= 0.001;
      return [x, y, z];
    };
    let far = 0.05;
    while (far < 0.2 && collar(...place(far)) < 0) far += 0.001;
    return place(far);
  });
  const bottom = round(pick(detail, 14, 9, 0), (angle) => skin(angle, hem + 0.006, -0.002));
  for (const [line, along] of [
    [neck, neck.length * pick(detail, 2, 1, 0)],
    [bottom, bottom.length * pick(detail, 2, 1, 0)],
  ] as const) {
    const curve = new CatmullRomCurve3(
      line.map((point) => new Vector3(...point)),
      true,
    );
    const rod = new TubeGeometry(curve, along, pick(detail, 0.0085, 0.01, 0), 6, true);
    part.add('cloth', rod, { colour: '#d6d6d6' });
  }
  // The zip.
  const top = (neck[0] as Point)[1];
  part.add(
    'gloss',
    tube(
      [hem + 0.01, 0.02, 0.1, 0.18, 0.26, top - 0.004].map((y): Point => skin(0, y, 0.0015)),
      0.0045,
      1,
    ),
    { colour: '#3d444b' },
  );
}

/**
 * Soft shading looks at everything that overlaps. Each piece of uniform is shaded by itself, or a
 * hat would darken the head that is inside it.
 */
function dressed(detail: Detail): Parts {
  const parts = build(detail);
  shade(parts, 0.25);
  const extras = uniforms(detail);
  for (const [name, part] of Object.entries(extras)) shade({ [name]: part }, 0.25);
  return { ...parts, ...extras };
}

export default { build: dressed, shading: 0 } satisfies ModelSource;
