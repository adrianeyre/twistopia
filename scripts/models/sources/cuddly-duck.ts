import { cuddlyDuck } from '../kit/keepsakes.ts';
import { Part } from '../kit/part.ts';
import type { ModelSource } from '../kit/part.ts';

export default {
  // It sits on the forearm, against the chest, and looks out.
  build: (detail) => ({
    item: new Part().join(cuddlyDuck(detail), { at: [0.05, 0.1, 0.02], turn: [0, 0.35, 0] }),
  }),
  shading: 0.3,
} satisfies ModelSource;
