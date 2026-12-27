import { yeti } from '../kit/indoor.ts';
import type { ModelSource } from '../kit/part.ts';

export default {
  build: (detail) => ({ static: yeti(detail) }),
  shading: 0.5,
} satisfies ModelSource;
