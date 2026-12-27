import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { cutout, polygon } from '../kit/buildings.ts';
import { rounded } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';
import { lumps, pebbles, sand, worn } from '../kit/wild.ts';

const [RUST, IRON] = ['#8a4f2e', '#4a433f'];
type Point = [number, number, number];

/** Rust gathers in patches, and more of it lower down. */
const rusty = (x: number, y: number, z: number): string => {
  const patch = lumps(x, y, z, 0.24) + lumps(z, y, x, 0.09) * 0.5 - y * 0.12;
  return patch > 0.25 ? '#a3622f' : patch > -0.15 ? RUST : patch > -0.6 ? '#65483a' : IRON;
};

/** The anchor by itself: its arms are at the bottom, and its ring at the top. */
function anchor(detail: Detail): Part {
  const part = new Part();
  const arms = Array.from({ length: 7 }, (_, index): Point => {
    const angle = (index / 6) * 1.18;
    return [Math.sin(angle) * 1.12, 1.12 - Math.cos(angle) * 1.12, 0];
  });
  const shape = blend(
    0.07,
    limb([0, 0, 0], [0, 2.7, 0], 0.15, 0.1),
    ...arms
      .slice(1)
      .map((point, index) =>
        mirrored(limb(arms[index] as Point, point, 0.16 - index * 0.012, 0.15 - index * 0.012)),
      ),
    egg([0, -0.06, 0], [0.24, 0.13, 0.17]),
  );
  part.add(
    'metal',
    sculpt(
      detail === 0 ? worn(shape, 0.008, 0.07) : shape,
      [-1.35, -0.3, -0.4],
      [1.35, 2.95, 0.4],
      pick(detail, 0.055, 0.095, 0.18),
      rusty,
    ),
  );
  // A broad, pointed blade on the end of each arm, which faces the ring.
  const blade = cutout(
    polygon([
      [0, 0.44],
      [0.13, 0.24],
      [0.27, 0.02],
      [0.29, -0.16],
      [0.2, -0.27],
      [0, -0.3],
      [-0.2, -0.27],
      [-0.29, -0.16],
      [-0.27, 0.02],
      [-0.13, 0.24],
    ]),
    0.09,
    detail,
  );
  for (const side of [-1, 1]) {
    const fluke = new Part();
    fluke.add('metal', blade, {
      at: [-0.045 - side * 0.09, 0, 0],
      turn: [0, Math.PI / 2, 0],
      colour: '#7d4a30',
    });
    part.join(fluke, { at: [side * 0.98, 0.72, 0], turn: [0, 0, side * -0.38] });
  }
  // The stock is oak, in two halves held by iron bands. It lies across the arms.
  part.add('wood', rounded([0.24, 0.26, 1.9], 0.05, detail), {
    at: [0, 2.3, 0],
    colour: '#6f4e33',
  });
  for (const z of [-0.78, -0.3, 0.3, 0.78]) {
    if (detail === 2) continue;
    part.add('metal', rounded([0.27, 0.29, 0.09], 0.02, detail), {
      at: [0, 2.3, z],
      colour: '#574138',
    });
  }
  part.add(
    'metal',
    new TorusGeometry(0.25, 0.05, pick(detail, 10, 6, 4), pick(detail, 30, 16, 9)),
    {
      at: [0, 2.93, 0],
      turn: [0, 0.6, 0],
      colour: '#6b4a38',
    },
  );
  return part;
}

function scene(detail: Detail): Part {
  const part = new Part();
  sand(part, [0, 0, 0], [1.45, 0.3, 1.3], detail);
  // One arm has sunk into the sand, so the whole thing leans.
  part.join(anchor(detail), { at: [0.05, 0.08, -0.05], turn: [0.16, 0.35, -0.24], size: 0.98 });
  // The chain runs down from the ring, and off across the sand.
  const path: Point[] = [
    [0.66, 2.78, 0.42],
    [0.76, 2.3, 0.56],
    [0.84, 1.6, 0.66],
    [0.9, 0.9, 0.74],
    [0.92, 0.36, 0.76],
    [0.66, 0.24, 0.92],
    [0.2, 0.25, 0.94],
    [-0.28, 0.24, 0.8],
    [-0.72, 0.19, 0.72],
    [-1.08, 0.09, 0.58],
  ];
  const links = pick(detail, 27, 27, 14);
  for (let link = 0; link < links; link++) {
    const place = (link / links) * (path.length - 1);
    const [a, b] = [path[Math.floor(place)], path[Math.floor(place) + 1]] as [Point, Point];
    const share = place % 1;
    const at = [0, 1, 2].map(
      (axis) => (a[axis] as number) + ((b[axis] as number) - (a[axis] as number)) * share,
    ) as Point;
    const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    part.add(
      'metal',
      new TorusGeometry(0.075, 0.024, pick(detail, 7, 4, 3), pick(detail, 16, 9, 6)),
      {
        at,
        turn: [link % 2 ? Math.PI / 2 : 0, Math.atan2(-dz, dx), Math.atan2(dy, Math.hypot(dx, dz))],
        size: [1.5, 1, 1],
        colour: link % 3 ? '#6b4a38' : '#7d5236',
      },
    );
  }
  if (detail === 2) return part;
  // Barnacles on the iron, and things that the tide has left behind.
  for (let index = 0; index < pick(detail, 26, 10, 0); index++) {
    const y = 0.45 + (index % 9) * 0.13;
    const angle = index * 2.1;
    part.add('matte', new CylinderGeometry(0.014, 0.034, 0.035, 7), {
      at: [0.12 + y * 0.235 + Math.sin(angle) * 0.13, y, 0.02 + y * 0.15 + Math.cos(angle) * 0.13],
      turn: [Math.cos(angle) * 1.4, 0, -Math.sin(angle) * 1.4],
      colour: '#ddd5c4',
      vary: 0.12,
    });
  }
  const star = blend(
    0.03,
    ...[0, 1, 2, 3, 4].map((arm) => {
      const angle = (arm / 5) * Math.PI * 2;
      return limb(
        [0, 0.02, 0],
        [Math.sin(angle) * 0.17, 0.005, Math.cos(angle) * 0.17],
        0.042,
        0.016,
      );
    }),
  );
  part.add(
    'matte',
    sculpt(
      star,
      [-0.24, -0.06, -0.24],
      [0.24, 0.1, 0.24],
      pick(detail, 0.017, 0.03, 0),
      () => '#e07b3c',
    ),
    {
      at: [-0.62, 0.22, 0.28],
      turn: [0.12, 0.4, 0.1],
    },
  );
  part.add(
    'gloss',
    new SphereGeometry(
      0.1,
      pick(detail, 18, 9, 0),
      pick(detail, 8, 5, 0),
      0,
      Math.PI * 2,
      0,
      Math.PI / 2,
    ),
    {
      at: [0.55, 0.19, -0.72],
      size: [1, 0.7, 1.15],
      colour: (x, _y, z) =>
        Math.sin(Math.atan2(x - 0.55, z + 0.72) * 9) > 0 ? '#f3c9b2' : '#fbe9dc',
    },
  );
  pebbles(
    part,
    [
      [-0.98, -0.3, 0.1],
      [1.05, -0.1, 0.12],
      [0.86, -0.42, 0.07],
      [-0.5, -0.86, 0.09],
    ],
    ['#a99a80', '#8f8570'],
    detail,
  );
  return part;
}

export default {
  build: (detail) => ({ static: scene(detail) }),
  shading: 0.45,
} satisfies ModelSource;
