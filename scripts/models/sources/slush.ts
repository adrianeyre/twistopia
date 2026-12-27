import { slush } from '../kit/treats.ts';
import type { ModelSource } from '../kit/part.ts';

export default {
  build: (detail) => ({ item: slush(detail) }),
  shading: 0,
} satisfies ModelSource;
