import { BALLOONS } from '../kit/keepsakes.ts';
import type { ModelSource } from '../kit/part.ts';

export default {
  /** Several kinds, so that a crowd is not all alike. */
  build: (detail) =>
    Object.fromEntries(
      BALLOONS.map((make, index) => [index === 0 ? 'item' : `item-${index + 1}`, make(detail)]),
    ),
  shading: 0,
} satisfies ModelSource;
