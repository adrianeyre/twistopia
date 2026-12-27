import { SphereGeometry } from 'three';
import { PAINT, rounded } from './fairground.ts';
import { Part, pick } from './part.ts';
import type { Detail } from './part.ts';

type Point = readonly [number, number, number];
const [WHITE, ORANGE] = ['#f5f3ea', '#f0762b'];

/** A puffin standing on a post. It has a plump body, a white face and a bright beak. */
export function puffin(
  part: Part,
  [x, y, z]: Point,
  turn: number,
  size: number,
  detail: Detail,
): void {
  const bird = new Part();
  const [round, high] = [pick(detail, 22, 12, 7), pick(detail, 16, 9, 5)];
  bird.add('gloss', new SphereGeometry(0.2, round, high), {
    at: [0, 0.26, 0],
    size: [0.9, 1.25, 0.95],
    colour: (_x, _y, pz) => (pz < -0.05 ? WHITE : '#20252c'),
  });
  bird.add('gloss', new SphereGeometry(0.14, round, high), {
    at: [0, 0.56, -0.03],
    colour: (px, py, pz) => (Math.abs(px) > 0.03 && pz < 0.02 && py < 0.64 ? WHITE : '#20252c'),
  });
  bird.add('gloss', new SphereGeometry(0.09, round, high), {
    at: [0, 0.54, -0.17],
    size: [0.42, 0.95, 1.1],
    colour: (_x, _y, pz) => (pz < -0.2 ? ORANGE : pz < -0.17 ? PAINT.yellow : '#4a5866'),
  });
  if (detail < 2) {
    for (const side of [-1, 1]) {
      bird.add('gloss', new SphereGeometry(0.022, 8, 6), {
        at: [side * 0.115, 0.6, -0.1],
        colour: '#101214',
      });
      bird.add('gloss', new SphereGeometry(0.13, 12, 8), {
        at: [side * 0.17, 0.28, 0.03],
        size: [0.25, 1.35, 0.75],
        turn: [0.2, 0, side * 0.12],
        colour: '#20252c',
      });
      bird.add('gloss', rounded([0.09, 0.03, 0.14], 0.012, detail), {
        at: [side * 0.07, 0.015, -0.06],
        colour: ORANGE,
      });
    }
  }
  part.join(bird, { at: [x, y, z], turn: [0, turn, 0], size });
}
