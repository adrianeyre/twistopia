import { SphereGeometry } from 'three';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blend, carve, egg, limb, mirrored, sculpt, slab } from '../kit/sculpt.ts';
import type { Form } from '../kit/sculpt.ts';
import { lumps, mossy, pebbles, sand, tufts, vine, worn } from '../kit/wild.ts';

/** Six metres square. The skull looks towards +Z, with a cave for a mouth. */

function rock(detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.095, 0.17, 0.36);
  const head = blend(
    0.55,
    egg([0, 3.45, -0.35], [2.02, 1.88, 1.95]),
    // Cheeks, brow and the jaw that sinks into the ground.
    mirrored(egg([1.22, 2.45, 0.85], [0.62, 0.5, 0.6])),
    mirrored(limb([0.25, 3.55, 1.45], [1.35, 3.72, 0.95], 0.34, 0.3)),
    slab([0, 1.1, 0.1], [1.28, 1.15, 1.25], 0.5),
    egg([0, 1.75, 1.05], [1.0, 0.62, 0.62]),
  );
  const holes = [
    mirrored(egg([0.78, 2.98, 1.45], [0.54, 0.5, 0.72])),
    // The nose is a hole in the shape of an upside-down heart.
    mirrored(limb([0.05, 2.62, 1.85], [0.2, 2.2, 1.7], 0.13, 0.15)),
    // The mouth is a cave with an arched roof.
    limb([0, 0.0, 1.9], [0, 0.72, 1.7], 0.72, 0.72),
    limb([0, 0.55, 1.6], [0, 0.55, 0.3], 0.7, 0.6),
  ];
  const outcrop = blend(
    0.4,
    egg([-2.1, 0.35, -0.6], [0.75, 0.85, 1.2]),
    egg([2.15, 0.3, -0.3], [0.7, 0.7, 1.3]),
    egg([0.4, 0.4, -2.0], [1.7, 0.95, 0.75]),
    egg([-1.75, 0.15, 1.35], [0.7, 0.5, 0.6]),
    egg([1.8, 0.12, 1.5], [0.6, 0.42, 0.55]),
  );
  // Cracks that follow the weather, and layers in the stone.
  const layered = (form: Form): Form =>
    detail === 2
      ? form
      : (x, y, z) => form(x, y, z) + Math.sin(y * 9 + lumps(x, 0, z, 0.9) * 2.4) * 0.022;
  const stone = worn(
    layered(blend(0.3, carve(0.14, head, ...holes), outcrop)),
    pick(detail, 0.05, 0.05, 0),
    0.34,
  );
  const paint = mossy('#bdb094', '#6b6f3a', -0.25);
  part.add(
    'matte',
    sculpt(stone, [-2.95, -0.25, -2.85], [2.95, 5.55, 2.6], cell, () => '#ffffff'),
    {
      colour: (x, y, z, normal) => {
        // The holes are dark inside, however the light falls.
        const deep = Math.min(...holes.map((hole) => hole(x, y, z)));
        const inside = Math.min(1, Math.max(0, (0.12 - deep) * 2.6));
        return paint(x, y, z, normal).multiplyScalar(1 - inside * 0.72);
      },
    },
  );
  // Teeth hang from the top of the cave.
  const teeth = sculpt(
    blend(
      0.03,
      ...[-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map((place) =>
        slab(
          [place * 0.235, 1.42 - Math.abs(place) * 0.045, 1.58 - Math.abs(place) * 0.05],
          [0.105, 0.2, 0.1],
          0.055,
        ),
      ),
    ),
    [-0.85, 1.0, 1.3],
    [0.85, 1.75, 1.8],
    pick(detail, 0.045, 0.07, 0.13),
    () => '#d9cfb4',
  );
  part.add('matte', teeth);
  // Fires that burn in its eyes. They are steady, so nothing flashes.
  for (const side of [-1, 1]) {
    part.add('bulb', new SphereGeometry(0.17, pick(detail, 16, 9, 6), pick(detail, 12, 7, 4)), {
      at: [side * 0.74, 2.92, 1.0],
      colour: '#ff9440',
    });
  }
  return part;
}

function scene(detail: Detail): Part {
  const part = new Part();
  sand(part, [0, 0, 0], [2.62, 0.22, 2.6], detail);
  part.join(rock(detail), { size: 0.98 });
  if (detail === 2) return part;
  // Sand has blown into the mouth, with a trail of coins that leads inside.
  part.add('gold', new SphereGeometry(0.36, pick(detail, 16, 9, 0), pick(detail, 9, 5, 0)), {
    at: [0.12, 0.24, 0.6],
    size: [1, 0.55, 0.8],
    colour: '#e0a92c',
  });
  for (let coin = 0; coin < 26; coin++) {
    part.add('gold', new SphereGeometry(0.06, 9, 5), {
      at: [Math.sin(coin * 2.4) * 0.42, 0.22 - coin * 0.0035, 0.7 + coin * 0.075],
      size: [1, 0.25, 1],
      colour: '#f0b83a',
    });
  }
  vine(
    part,
    [
      [-1.1, 5.0, 0.1],
      [-1.55, 4.4, 0.75],
      [-1.75, 3.6, 0.85],
      [-1.8, 2.8, 0.9],
      [-1.86, 2.1, 0.75],
    ],
    detail,
    { leaves: 26, size: 0.2 },
  );
  vine(
    part,
    [
      [1.4, 4.75, -0.2],
      [1.85, 4.0, 0.2],
      [1.96, 3.2, 0.4],
      [1.98, 2.5, 0.35],
    ],
    detail,
    { leaves: 20, size: 0.2 },
  );
  vine(
    part,
    [
      [0.5, 5.25, -0.6],
      [0.9, 5.05, 0.3],
      [1.2, 4.6, 0.85],
      [1.3, 4.2, 1.05],
    ],
    detail,
    { leaves: 16, size: 0.18 },
  );
  tufts(
    part,
    [
      [-2.3, 0.7, 0.2],
      [2.45, 0.55, -0.9],
      [0.9, 1.1, -2.2],
      [-0.5, 5.25, -0.4],
      [0.1, 5.3, -0.2],
      [-1.9, 0.5, 1.5],
    ],
    detail,
    { tall: 0.5, each: 12 },
  );
  pebbles(
    part,
    [
      [-1.05, 2.45, 0.16],
      [-0.8, 2.6, 0.1],
      [1.15, 2.4, 0.2],
      [2.5, 0.95, 0.15],
      [-2.6, 0.9, 0.13],
    ],
    ['#a99a80', '#8f8570'],
    detail,
  );
  return part;
}

export default {
  build: (detail) => ({ static: scene(detail) }),
  shading: 0.55,
} satisfies ModelSource;
