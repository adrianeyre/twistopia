import { cuddlyBear } from '../kit/keepsakes.ts';
import { Part } from '../kit/part.ts';
import type { ModelSource } from '../kit/part.ts';

export default {
  // It sits on the forearm, against the chest, and looks out.
  build: (detail) => ({
    item: new Part().join(cuddlyBear(detail), { at: [0.05, 0.12, 0.015], turn: [0, 0.3, 0] }),
  }),
  shading: 0.3,
} satisfies ModelSource;
