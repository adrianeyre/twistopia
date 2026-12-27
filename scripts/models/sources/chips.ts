import { chips } from '../kit/treats.ts';
import type { ModelSource } from '../kit/part.ts';

export default {
  build: (detail) => ({ item: chips(detail) }),
  shading: 0,
} satisfies ModelSource;
