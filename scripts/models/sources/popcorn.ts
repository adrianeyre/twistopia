import type { ModelSource } from '../kit/part.ts';
import { popcorn } from '../kit/snacks.ts';

export default {
  build: (detail) => ({ item: popcorn(detail) }),
  shading: 0,
} satisfies ModelSource;
