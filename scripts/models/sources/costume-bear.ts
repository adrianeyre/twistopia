import { CylinderGeometry, SphereGeometry } from 'three';
import { costume, front, suit } from '../kit/costumes.ts';
import { lathe, tube } from '../kit/fairground.ts';
import { pick } from '../kit/part.ts';
import type { Detail, Part } from '../kit/part.ts';
import { blend, egg, mirrored, sculpt } from '../kit/sculpt.ts';
import type { Form } from '../kit/sculpt.ts';

const [FUR, CREAM, INK] = ['#b9733a', '#f7e2bb', '#2a1c16'];
type Point = [number, number, number];
/** A bear's head, big enough to cover a head and its hair. */
function mascot(part: Part, detail: Detail): void {
  const eyes = [0.07, 0.182] as const;
  if (detail === 2) {
    const add = (size: Point, at: Point, colour: string, sides = 6) =>
      part.add('gloss', new SphereGeometry(1, sides, 4), { at, size, colour });
    add([0.208, 0.195, 0.2], [0, 0.15, 0], FUR, 8);
    add([0.09, 0.066, 0.06], [0, 0.092, -0.182], CREAM);
    for (const side of [-1, 1]) {
      part.add('gloss', new CylinderGeometry(0.066, 0.066, 0.05, 6), {
        at: [side * 0.148, 0.31, 0.005],
        turn: [Math.PI / 2, 0, 0],
        colour: FUR,
      });
      part.box('gloss', [0.036, 0.05, 0.02], {
        at: [side * eyes[0], eyes[1], -0.183],
        colour: INK,
      });
    }
    part.box('gloss', [0.05, 0.03, 0.02], { at: [0, 0.122, -0.238], colour: INK });
    return;
  }
  const cell = pick(detail, 0.0255, 0.04, 1);
  const skull = blend(
    0.05,
    egg([0, 0.155, 0], [0.202, 0.19, 0.195]),
    mirrored(egg([0.085, 0.085, -0.045], [0.12, 0.1, 0.12])),
  );
  const fur = blend(0.022, skull, mirrored(egg([0.15, 0.315, 0.005], [0.068, 0.068, 0.036])));
  part.add(
    'gloss',
    sculpt(fur, [-0.27, -0.09, -0.27], [0.27, 0.43, 0.27], cell, () => FUR),
  );
  const muzzle = blend(
    0.03,
    egg([0, 0.088, -0.175], [0.088, 0.062, 0.062]),
    mirrored(egg([0.034, 0.096, -0.198], [0.046, 0.04, 0.042])),
  );
  part.add(
    'gloss',
    sculpt(muzzle, [-0.13, -0.01, -0.28], [0.13, 0.19, -0.09], cell * 0.72, () => CREAM),
  );
  const detailed = (radius: number) =>
    new SphereGeometry(radius, pick(detail, 16, 7, 4), pick(detail, 11, 5, 3));
  /** Where a shape's surface is, looking at its face from the front. */
  const surface = (form: Form, x: number, y: number) => {
    let z = -0.4;
    while (z < 0 && form(x, y, z) > 0) z += 0.001;
    return z;
  };
  for (const side of [-1, 1]) {
    part.add('gloss', detailed(1), {
      at: [side * 0.151, 0.318, -0.022],
      size: [0.043, 0.043, 0.018],
      colour: '#f0b98e',
    });
    const [x, y] = [side * eyes[0], eyes[1]];
    const z = surface(skull, x, y);
    part.add('gloss', detailed(1), {
      at: [x, y, z + 0.004],
      turn: [0.08, side * -0.35, 0],
      size: [0.023, 0.032, 0.016],
      colour: INK,
    });
    // Rosy cheeks.
    const cheek = [side * 0.128, 0.105] as const;
    part.add('gloss', detailed(1), {
      at: [cheek[0], cheek[1], surface(skull, ...cheek) + 0.006],
      turn: [0, side * -0.75, 0],
      size: [0.03, 0.021, 0.0115],
      colour: '#e58a6a',
    });
    if (detail > 0) continue;
    part.add('gloss', new SphereGeometry(0.0075, 8, 6), {
      at: [x - 0.007, y + 0.012, z - 0.0105],
      colour: '#ffffff',
    });
    const brow = [0.045, 0.072, 0.1].map((along, index): Point => {
      const height = 0.234 + (index === 1 ? 0.009 : 0);
      return [side * along, height, surface(skull, side * along, height) - 0.001];
    });
    part.add('gloss', tube(brow, 0.0065, 1), { colour: '#6e3f1e' });
  }
  part.add('gloss', detailed(1), {
    at: [0, 0.124, surface(muzzle, 0, 0.118) - 0.002],
    size: [0.03, 0.021, 0.017],
    colour: INK,
  });
  const mouth = (points: readonly (readonly [number, number])[]) =>
    part.add(
      'gloss',
      tube(
        points.map(([x, y]): Point => [x, y, surface(muzzle, x, y) - 0.0005]),
        0.0042,
        1,
      ),
      { colour: INK },
    );
  mouth([
    [0, 0.108],
    [0, 0.09],
    [0, 0.076],
  ]);
  mouth([
    [-0.05, 0.082],
    [-0.028, 0.067],
    [0, 0.074],
    [0.028, 0.067],
    [0.05, 0.082],
  ]);
  // A red neckerchief hides where the costume ends.
  part.add(
    'gloss',
    lathe(
      [
        [0.05, -0.062],
        [0.128, -0.078],
        [0.136, -0.07],
        [0.13, -0.045],
        [0.118, -0.01],
        [0.1, 0.02],
      ],
      pick(detail, 26, 14, 8),
    ),
    { size: [1.08, 1, 0.94], colour: '#c8322a' },
  );
}

/** A big brown bear, who carries balloons. */
export default costume((c) => {
  suit(c, { fur: FUR, belly: CREAM, pads: '#6e3f1e', fat: 0.05 });
  mascot(c.on('head'), c.detail);
  c.blob('hips', 'cloth', [0, 0.02, 0.17], [0.05, 0.05, 0.045], FUR);
  // A heart, sewn on where a bear's heart is.
  const tummy = egg([0, 0.13, -0.05], [0.16, 0.215, 0.165]);
  const z = front(tummy, -0.06, 0.24);
  const heart = blend(
    0.012,
    egg([-0.075, 0.246, z], [0.02, 0.02, 0.012]),
    egg([-0.045, 0.246, z], [0.02, 0.02, 0.012]),
    egg([-0.06, 0.228, z], [0.021, 0.024, 0.012]),
  );
  c.form('chest', 'gloss', heart, [-0.11, 0.19, z - 0.03], [-0.01, 0.28, z + 0.03], '#c8322a', 0.5);
});
