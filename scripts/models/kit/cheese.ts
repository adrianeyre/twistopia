import { Color } from 'three';
import type { Point } from './coaster.ts';
import { tube } from './fairground.ts';
import { Part, pick } from './part.ts';
import type { Detail, Placing } from './part.ts';
import { blob } from './round.ts';
import { ball, blend, carve, egg, limb, mirrored, sculpt } from './sculpt.ts';
import type { Form } from './sculpt.ts';

/** Mice, and what mice like. */

export const CHEDDAR = { inside: '#ffcb3d', hole: '#e8a427', rind: '#e2463f' } as const;

export interface MouseLook {
  readonly fur: string;
  readonly belly: string;
  readonly scarf: string;
}

/** A plump mouse that sits up and faces +Z. It is 1 m tall to the top of its head. */
export function mouse(
  part: Part,
  { fur, belly, scarf }: MouseLook,
  placing: Placing,
  detail: Detail,
  /** Holds its paws up, to beg or to carry something. */
  isReaching = false,
): void {
  const own = new Part();
  const paw = isReaching ? 0.52 : 0.4;
  const form = blend(
    0.09,
    egg([0, 0.3, 0], [0.3, 0.33, 0.27]),
    egg([0, 0.74, 0.03], [0.22, 0.22, 0.22]),
    egg([0, 0.69, 0.2], [0.12, 0.1, 0.16]),
    mirrored(limb([0.2, 0.46, 0.08], [0.12, paw, 0.32], 0.075, 0.055)),
    mirrored(egg([0.17, 0.06, 0.18], [0.1, 0.07, 0.19])),
  );
  own.add(
    'gloss',
    sculpt(
      form,
      [-0.45, -0.05, -0.4],
      [0.45, 1.05, 0.5],
      pick(detail, 0.04, 0.075, 0.17),
      (x, y, z) => {
        const isBelly = (x / 0.21) ** 2 + ((y - 0.28) / 0.24) ** 2 < 1 && z > 0.12;
        return isBelly || (z > 0.2 && y > 0.6 && y < 0.74) ? belly : fur;
      },
    ),
  );
  const shape = blob(detail, 16);
  for (const side of [-1, 1]) {
    own.add('gloss', shape, {
      at: [side * 0.24, 0.98, -0.02],
      turn: [0, side * 0.3, side * -0.3],
      size: [0.18, 0.19, 0.035],
      colour: fur,
    });
    own.add('gloss', shape, {
      at: [side * 0.245, 0.98, 0.012],
      turn: [0, side * 0.3, side * -0.3],
      size: [0.125, 0.135, 0.028],
      colour: '#ffa3b1',
    });
    own.add('gloss', shape, {
      at: [side * 0.105, 0.81, 0.205],
      size: [0.042, 0.055, 0.035],
      colour: '#20242c',
    });
    if (detail > 0) continue;
    own.add('gloss', shape, { at: [side * 0.115, 0.83, 0.235], size: 0.012, colour: '#ffffff' });
    for (const rise of [0.05, 0, -0.05]) {
      own.add(
        'gloss',
        tube(
          [
            [side * 0.07, 0.69 + rise * 0.3, 0.31],
            [side * 0.3, 0.7 + rise, 0.27],
          ],
          0.005,
          2,
        ),
        { colour: '#4a525e' },
      );
    }
  }
  own.add('gloss', shape, { at: [0, 0.725, 0.36], size: [0.04, 0.034, 0.034], colour: '#ff7f95' });
  own.add(
    'gloss',
    tube(
      [
        [0, 0.08, -0.22],
        [0.2, 0.05, -0.42],
        [0.44, 0.07, -0.36],
        [0.5, 0.18, -0.18],
        [0.42, 0.26, -0.12],
      ],
      0.026,
      detail,
    ),
    { colour: '#ffa3b1' },
  );
  own.add('cloth', shape, { at: [0, 0.565, 0.02], size: [0.225, 0.055, 0.215], colour: scarf });
  part.join(own, placing);
}

/** Cuts round holes into a piece of cheese. */
export const holed = (form: Form, holes: readonly (readonly [...Point, number])[]): Form =>
  carve(0.12, form, ...holes.map(([x, y, z, radius]) => ball([x, y, z], radius)));

/** Goes from one colour to another as `distance` goes from below 0 to above it, over 0.2 m. */
export function melt(from: string, to: string, distance: number): string {
  const share = Math.min(1, Math.max(0, distance / 0.2 + 0.5));
  if (share === 0 || share === 1) return share ? to : from;
  return `#${new Color(from).lerp(new Color(to), share * share * (3 - 2 * share)).getHexString()}`;
}
