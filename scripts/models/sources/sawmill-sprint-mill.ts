import { CylinderGeometry } from 'three';
import { cutout, polygon } from '../kit/buildings.ts';
import { block } from '../kit/coaster.ts';
import type { Flat, Point } from '../kit/coaster.ts';
import { drum, hoop, saw } from '../kit/coasters.ts';
import { PAINT, bar, beam, bulb } from '../kit/fairground.ts';
import { lettering } from '../kit/letters.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { clump } from '../kit/plants.ts';
import { log } from '../kit/rustic.ts';

/**
 * A sawmill at work. The rails go straight through at 1.6 m, between two huge blades, under a
 * roof that stands on open posts.
 */
const [POST, BOARD, PALE, RED, STEEL] = ['#a56c3c', '#cf9654', '#edc78e', '#b9352b', '#cdd4da'];
const [HALF, LONG, EAVE, RIDGE] = [4.4, 11, 5.4, 8.3];

/** A blade as tall as a person, set in a bench beside the track, with a log part way through. */
function bench(part: Part, side: number, z: number, detail: Detail): void {
  const x = side * 3.05;
  part.add('metal', cutout(saw(1.45, pick(detail, 36, 24, 12), 0.1), 0.07, detail), {
    at: [x - 0.035, 2.0, z],
    turn: [0, Math.PI / 2, 0],
    colour: STEEL,
  });
  for (const [radius, wide, colour] of [
    [0.5, 0.16, RED],
    [0.16, 0.34, '#4c5259'],
  ] as const) {
    part.add('metal', new CylinderGeometry(radius, radius, wide, pick(detail, 26, 14, 8)), {
      at: [x, 2.0, z],
      turn: [0, 0, Math.PI / 2],
      colour,
    });
  }
  for (const out of [-0.4, 0.55]) {
    block(part, 'wood', [0.34, 0.16, 5.2], [x + side * out, 1.45, z], BOARD, detail);
    for (const end of [-2.3, -0.9, 0.9, 2.3]) {
      block(part, 'wood', [0.2, 1.4, 0.2], [x + side * out, 0.7, z + end], POST, detail);
    }
  }
  log(part, [x + side * 0.55, 1.92, z + side * 1.5], 2.6, 0.4, Math.PI / 2, detail);
  // Sawdust falls in a heap under the blade.
  part.add('matte', clump([0.75, 0.6, 1.1], pick(detail, 20, 11, 6), pick(detail, 10, 6, 4), 0.1), {
    at: [x + side * 0.1, 0.05, z],
    colour: '#f0d49a',
  });
}

function mill(detail: Detail): Part {
  const part = new Part();
  part.box('matte', [9.2, 0.12, LONG + 0.6], { at: [0, 0.03, 0], colour: '#c9ab78' }, 1.5);
  const rows = [-LONG / 2 + 0.3, -1.8, 1.8, LONG / 2 - 0.3];
  for (const z of rows) {
    for (const side of [-1, 1]) {
      bar(part, 'wood', [side * 4.2, 0, z], [side * 4.2, EAVE, z], 0.19, POST, detail);
      beam(part, [side * 4.2, EAVE - 1.1, z], [side * 3.0, EAVE + 0.05, z], 0.18, POST);
      // The roof frame, high enough for raised arms.
      beam(part, [side * 4.6, EAVE - 0.05, z], [0, RIDGE - 0.12, z], 0.2, POST);
    }
    beam(part, [-4.4, EAVE + 0.05, z], [4.4, EAVE + 0.05, z], 0.26, POST);
    beam(part, [0, EAVE, z], [0, RIDGE - 0.2, z], 0.18, POST);
  }
  for (const side of [-1, 1]) {
    beam(part, [side * 4.2, EAVE, -LONG / 2], [side * 4.2, EAVE, LONG / 2], 0.22, POST);
    // Boards of the roof, each a different shade, with a few let in for light.
    const slope = Math.atan2(RIDGE - EAVE + 0.1, HALF + 0.3);
    const boards = pick(detail, 26, 13, 4);
    for (let board = 0; board < boards; board++) {
      const z = ((board + 0.5) / boards - 0.5) * (LONG + 0.5);
      part.box(
        'wood',
        [5.55, 0.08, (LONG + 0.5) / boards - (detail === 0 ? 0.02 : 0)],
        {
          at: [side * 2.32, (EAVE + RIDGE) / 2 - 0.02 + (board % 2) * 0.03, z],
          turn: [0, 0, -side * slope],
          colour: board % 5 === 2 ? PALE : BOARD,
          vary: 0.16,
        },
        2,
      );
    }
    // Walls of slab wood along the outside.
    const slabs = pick(detail, 8, 4, 1);
    for (let slab = 0; slab < slabs; slab++) {
      part.box(
        'wood',
        [0.1, 1.7 / slabs - 0.02, LONG - 0.4],
        {
          at: [side * 4.36, 3.6 + ((slab + 0.5) / slabs) * 1.7, 0],
          colour: slab % 3 ? BOARD : '#b98048',
          vary: 0.12,
        },
        2,
      );
    }
  }
  beam(part, [0, RIDGE + 0.02, -LONG / 2 - 0.3], [0, RIDGE + 0.02, LONG / 2 + 0.3], 0.24, PALE);
  bench(part, 1, 0.6, detail);
  bench(part, -1, -0.6, detail);
  for (const [z, facing] of [
    [LONG / 2 - 0.1, 1],
    [-LONG / 2 + 0.1, -1],
  ] as const) {
    const gable: readonly Flat[] = [
      [-4.3, EAVE + 0.2],
      [4.3, EAVE + 0.2],
      [0, RIDGE - 0.1],
    ];
    part.add('wood', cutout(polygon(gable), 0.1, detail), {
      at: [0, 0, z - 0.05],
      colour: (x, y) => (Math.floor(x * 2.6 + 40) % 2 ? BOARD : y > 7 ? PALE : '#c58a4a'),
    });
    const face = new Part();
    face.add('metal', cutout(saw(1.0, pick(detail, 28, 18, 9)), 0.08, detail), {
      at: [0, 1.62, 0.02],
      colour: STEEL,
    });
    drum(face, 'gloss', [0, 1.62, 0.12], 0.4, 0.08, RED, detail);
    face.join(lettering('SAWMILL', { high: 0.62, colour: RED, material: 'gloss' }, detail), {
      at: [0, 0.02, 0.02],
    });
    if (detail < 2) {
      for (let light = 0; light < 15; light++) {
        bulb(face, [-3.9 + light * 0.557, -0.24, 0.12], 0.07, detail);
      }
    }
    part.join(face, {
      at: [0, EAVE + 0.32, z + facing * 0.06],
      turn: [0, facing > 0 ? 0 : Math.PI, 0],
    });
  }
  // Belts run over wheels under the roof, and drive both blades.
  for (const side of [-1, 1]) {
    const z = side * 0.6;
    part.add('gloss', hoop(0.62, 0.07, detail), {
      at: [side * 3.05, EAVE + 0.35, z + 0.02],
      turn: [0, Math.PI / 2, 0],
      colour: RED,
    });
    for (let spoke = 0; spoke < pick(detail, 3, 2, 0); spoke++) {
      const angle = (spoke / 3) * Math.PI;
      const [c, s] = [Math.cos(angle) * 0.6, Math.sin(angle) * 0.6];
      bar(
        part,
        'metal',
        [side * 3.05, EAVE + 0.35 - s, z - c],
        [side * 3.05, EAVE + 0.35 + s, z + c],
        0.035,
        RED,
        detail,
      );
    }
    for (const edge of [-1, 1]) {
      const [from, to]: [Point, Point] = [
        [side * 3.2, 2.0, z + edge * 0.16],
        [side * 3.2, EAVE + 0.35, z + edge * 0.6],
      ];
      bar(part, 'cloth', from, to, 0.035, '#4a3324', detail);
    }
  }
  bar(part, 'metal', [-4.2, EAVE + 0.35, 0], [4.2, EAVE + 0.35, 0], 0.06, PAINT.iron, detail);
  if (detail === 2) return part;
  // Logs that wait their turn, and planks that are ready to go.
  for (const [y, x] of [
    [0.36, 3.6],
    [0.36, 4.2],
    [0.86, 3.9],
  ] as const) {
    log(part, [x, y, 4.3], 2.0, 0.3, Math.PI / 2, detail);
  }
  for (let layer = 0; layer < 7; layer++) {
    for (let plank = 0; plank < 4; plank++) {
      block(
        part,
        'wood',
        [0.32, 0.1, 2],
        [-4.2 + plank * 0.35, 0.16 + layer * 0.125, 4.25],
        (layer + plank) % 2 ? PALE : '#dcae6c',
        detail,
      );
    }
  }
  for (const z of [-3.6, 0, 3.6]) {
    for (const x of [-2.3, 2.3]) {
      bar(part, 'metal', [x, EAVE, z], [x, EAVE - 0.35, z], 0.02, PAINT.iron, detail);
      part.add('bulb', clump([0.15, 0.19, 0.15], 12, 8, 0), {
        at: [x, EAVE - 0.5, z],
        colour: PAINT.bulb,
      });
    }
  }
  return part;
}

export default {
  build: (detail) => ({ static: mill(detail) }),
  shading: 0.6,
} satisfies ModelSource;
