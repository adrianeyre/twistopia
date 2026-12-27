import { CylinderGeometry } from 'three';
import type { Point } from './coaster.ts';
import { rounded } from './fairground.ts';
import { lettering } from './letters.ts';
import { Part, pick } from './part.ts';
import type { Detail, Placing } from './part.ts';
import { blob } from './round.ts';
import { wall } from './spinners-coaster.ts';

/** Painted wooden toys. */

export const TOY = {
  red: '#e23b32',
  blue: '#2f73c8',
  yellow: '#f7c531',
  green: '#3fa35a',
  cream: '#fff3d8',
  wood: '#d9ab6c',
} as const;

/**
 * A cube with a letter on each of its four upright sides. It stands on its base, and it is 1 m to
 * each side. The letters read from the front, then round to the right.
 */
export function letterBlock(
  part: Part,
  letters: string,
  [body, ink]: readonly [string, string],
  placing: Placing,
  detail: Detail,
): void {
  const own = new Part();
  own.add('gloss', rounded([1, 1, 1], 0.06, detail), { at: [0, 0.5, 0], colour: body });
  for (let side = 0; side < 4; side++) {
    const letter = letters[side % letters.length] as string;
    if (detail === 2 && letter === ' ') continue;
    const face = new Part();
    face.add('gloss', rounded([0.78, 0.78, 0.05], 0.02, detail), {
      at: [0, 0.5, 0.495],
      colour: TOY.cream,
    });
    face.join(
      lettering(
        letter,
        { high: 0.5, stroke: 0.2, colour: ink, material: 'gloss', deep: 0.03 },
        detail,
      ),
      { at: [0, 0.25, 0.52] },
    );
    own.join(face, { turn: [0, (side * Math.PI) / 2, 0] });
  }
  part.join(own, placing);
}

/** A painted top, 1 m tall, that spins on its point at y = 0. */
export function toyTop(
  part: Part,
  [first, second, third]: readonly [string, string, string],
  placing: Placing,
  detail: Detail,
): void {
  const own = new Part();
  const around = pick(detail, 48, 24, 12);
  wall(
    own,
    [
      [0.03, 0],
      [0.05, 0.06],
      [0.3, 0.2],
      [0.47, 0.36],
      [0.5, 0.45],
      [0.44, 0.55],
      [0.2, 0.63],
      [0.07, 0.66],
    ],
    [around, pick(detail, 28, 14, 7)],
    (round, high) => {
      if (high < 0.14) return '#c3ccd4';
      if (high < 0.4) return Math.floor(round * 12) % 2 ? first : TOY.cream;
      if (high < 0.5) return second;
      if (high < 0.66) return third;
      return high < 0.8 ? TOY.cream : second;
    },
    { twist: 0.06 },
  );
  own.add('wood', new CylinderGeometry(0.045, 0.045, 0.28, pick(detail, 14, 8, 5)), {
    at: [0, 0.78, 0],
    colour: TOY.wood,
  });
  own.add('gloss', blob(detail, 16), {
    at: [0, 0.94, 0],
    size: [0.09, 0.075, 0.09],
    colour: first,
  });
  part.join(own, placing);
}

/** A block of plain painted wood. */
export function plainBlock(
  part: Part,
  size: Point,
  at: Point,
  colour: string,
  detail: Detail,
  turn: Point = [0, 0, 0],
): void {
  part.add('gloss', rounded(size, Math.min(0.12, Math.min(...size) * 0.12), detail), {
    at,
    turn,
    colour,
    vary: 0.03,
  });
}
