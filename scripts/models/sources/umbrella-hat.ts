import type { ModelSource } from '../kit/part.ts';
import { umbrellaHat } from '../kit/snacks.ts';

const COLOURS = [
  ['#d8342c', '#ffd23f', '#2f7fd0', '#3fa65a'],
  ['#2f7fd0', '#ffffff'],
  ['#ff8fc0', '#fff1d6'],
] as const;

export default {
  /** Several kinds, so that a crowd is not all alike. */
  build: (detail) =>
    Object.fromEntries(
      COLOURS.map((colours, index) => [
        index === 0 ? 'item' : `item-${index + 1}`,
        umbrellaHat(detail, colours),
      ]),
    ),
  shading: 0,
} satisfies ModelSource;
