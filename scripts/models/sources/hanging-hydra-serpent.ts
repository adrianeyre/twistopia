import { CylinderGeometry, Vector3 } from 'three';
import type { Point } from '../kit/coaster.ts';
import { fern } from '../kit/landscape.ts';
import { bareTree, drum, ground, rubble } from '../kit/masonry.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { scaly, serpentHead } from '../kit/serpents.ts';
import { pebbles } from '../kit/wild.ts';

/**
 * A serpent with seven heads, risen from a green pool. The train flies between its necks, so
 * nothing comes within 2 m of the rails, which are 4 m up.
 */
const HIDE = { back: '#1f6b46', side: '#3f9a50', belly: '#e3d98a' };
const STONES = ['#6f7a62', '#7f8a6f', '#5f6a55'];

/** Where each neck leaves the water, where its head is, and how big that is. */
const NECKS: readonly { from: Point; head: Point; size: number; roar: number; nod: number }[] = [
  { from: [-3.4, 0, -4.2], head: [-0.4, 9.7, 0.6], size: 3, roar: 1, nod: -0.5 },
  { from: [-5.2, 0, -2.6], head: [-4, 8.2, 2.4], size: 2.3, roar: 0.7, nod: -0.3 },
  { from: [5, 0, -3.6], head: [4, 8.6, 1.4], size: 2.4, roar: 1, nod: -0.35 },
  { from: [-6.4, 0, -0.2], head: [-6.2, 5.6, 4.6], size: 2, roar: 1, nod: -0.05 },
  { from: [6.4, 0, -0.8], head: [6.1, 5.8, 4], size: 2.1, roar: 0.6, nod: -0.1 },
  { from: [-4.6, 0, 1.2], head: [-3.9, 3.1, 6], size: 1.8, roar: 0.5, nod: 0.12 },
  { from: [4.8, 0, 1.6], head: [4, 3.2, 6.2], size: 1.8, roar: 1, nod: 0.1 },
];

function hydra(detail: Detail): Part {
  const part = new Part();
  ground(part, [8.9, 8.9], ['#5f7443', '#6a5c3f'], detail);
  part.add('water', new CylinderGeometry(7.6, 7.6, 0.06, pick(detail, 48, 28, 14)), {
    at: [0, 0.17, 0],
    size: [1, 1, 1.02],
    colour: '#5fae5a',
  });
  for (const { from, head, size, roar, nod } of NECKS) {
    // Every head turns towards the train that comes from +Z.
    const yaw = Math.PI - Math.atan2(head[0], 13) * 0.9;
    const face = new Vector3(0, 0, -1)
      .applyAxisAngle(new Vector3(1, 0, 0), nod)
      .applyAxisAngle(new Vector3(0, 1, 0), yaw);
    const behind = (away: number): Point => [
      head[0] - face.x * away * size,
      head[1] - face.y * away * size,
      head[2] - face.z * away * size,
    ];
    const [a, b] = [behind(0.3), behind(0.95)];
    const out = Math.sign(from[0]);
    const thick = size * 0.21;
    scaly(
      part,
      {
        path: [
          [from[0], -0.6, from[2]],
          [from[0] + out * 0.5, head[1] * 0.28, from[2] - 0.9],
          [from[0] + out * 0.35, head[1] * 0.62, from[2] - 0.7],
          [
            (from[0] + b[0]) / 2 + out * 0.2,
            Math.max(b[1], head[1]) * 0.94 + 0.35,
            (from[2] + b[2]) / 2,
          ],
          [b[0], b[1] + size * 0.08, b[2]],
          a,
        ],
        radius: (along) => thick * (1.75 - along * 0.75),
        hide: HIDE,
        under: [0, -0.5, 1],
        spines: { high: (along) => (along > 0.08 ? size * 0.2 : 0), colour: '#8a5cc0' },
      },
      detail,
    );
    part.join(
      serpentHead(
        { ...HIDE, eye: '#ffd23a', horns: 'spikes', horn: '#6a4c93', frill: '#8a5cc0', roar },
        detail,
      ),
      { at: head, size, turn: [nod * Math.cos(yaw), yaw, 0] },
    );
  }
  // Loops of its body break the surface, and the end of its tail flicks up behind.
  for (const [x, z, long, high, turn] of [
    [-6.2, 3.4, 1.9, 1, 1.2],
    [6.3, 2.6, 1.8, 0.9, -1.1],
    [-2.6, 6.5, 1.5, 0.7, 0.2],
  ] as const) {
    const [cos, sin] = [Math.cos(turn) * long, Math.sin(turn) * long];
    scaly(
      part,
      {
        path: [
          [x - cos, -0.5, z - sin],
          [x - cos * 0.6, high * 0.7, z - sin * 0.6],
          [x, high, z],
          [x + cos * 0.6, high * 0.7, z + sin * 0.6],
          [x + cos, -0.5, z + sin],
        ],
        radius: () => 0.6,
        hide: HIDE,
        spines: { high: () => 0.55, colour: '#8a5cc0' },
      },
      detail,
    );
  }
  scaly(
    part,
    {
      path: [
        [3.4, -0.5, -6],
        [4.2, 1.6, -6.8],
        [5.6, 3, -6.6],
        [6.6, 4.4, -5.8],
        [6.2, 5.8, -5.2],
      ],
      radius: (along) => 0.5 * (1 - along * 0.9),
      hide: HIDE,
      spines: { high: (along) => 0.5 * (1.1 - along), colour: '#8a5cc0' },
    },
    detail,
  );
  // What is left of a temple that stood here before the water came.
  for (const [x, z, high] of [
    [-7.4, -5.2, 3.4],
    [7.5, -3.6, 1.7],
    [-7.6, 6.2, 1.3],
    [7.4, 6.4, 2.5],
  ] as const) {
    drum(
      part,
      { at: [x, 0.1, z], radius: [0.62, 0.55], height: high, course: 0.62, colours: STONES },
      detail,
    );
    if (high > 2)
      part.add('matte', new CylinderGeometry(0.85, 0.62, 0.35, 8), {
        at: [x, high + 0.25, z],
        colour: '#8a9578',
      });
  }
  bareTree(part, [-6.2, 0.1, -7.2], 6.5, '#5d5144', detail, 1.4);
  bareTree(part, [2.6, 0.1, -7.6], 4.2, '#5d5144', detail, 3.1);
  rubble(
    part,
    [
      [-7.9, 2.4, 0.6],
      [7.8, 1.6, 0.7],
      [-5.2, 7.7, 0.6],
      [5.4, 7.8, 0.5],
    ],
    STONES,
    detail,
  );
  const pads = pick(detail, 22, 12, 0);
  for (let index = 0; index < pads; index++) {
    const angle = index * 2.4;
    const out = 3 + ((index * 7) % 10) * 0.42;
    part.add('leaf', new CylinderGeometry(0.34, 0.3, 0.03, 9, 1, false, 0.3, 5.7), {
      at: [Math.cos(angle) * out, 0.22, Math.sin(angle) * out],
      turn: [0, angle * 3, 0],
      size: 0.8 + (index % 4) * 0.2,
      colour: index % 3 ? '#4f8f3e' : '#6aa84a',
    });
    if (index % 5 === 0)
      part.add('glow', new CylinderGeometry(0.05, 0.13, 0.16, 7), {
        at: [Math.cos(angle) * out, 0.32, Math.sin(angle) * out],
        colour: '#d9a8ff',
      });
  }
  for (let index = 0; index < 18; index++) {
    const angle = index * 0.349 + 0.1;
    if (Math.abs(Math.cos(angle)) < 0.3) continue;
    fern(part, [Math.cos(angle) * 8, 0.12, Math.sin(angle) * 8], 0.9 + (index % 3) * 0.3, detail);
  }
  pebbles(
    part,
    Array.from(
      { length: 20 },
      (_, index) =>
        [
          Math.cos(index * 1.9) * 7.9,
          Math.sin(index * 1.9) * 7.9,
          0.2 + (index % 3) * 0.07,
        ] as const,
    ),
    STONES,
    detail,
  );
  return part;
}

export default {
  build: (detail) => ({ static: hydra(detail) }),
  shading: 0.45,
} satisfies ModelSource;
