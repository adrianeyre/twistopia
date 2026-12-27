import type { ModelSource } from '../kit/part.ts';
import { mintTea } from '../kit/snacks.ts';

export default {
  build: (detail) => ({ item: mintTea(detail) }),
  shading: 0,
} satisfies ModelSource;
