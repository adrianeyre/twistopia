import { coffee } from '../kit/treats.ts';
import type { ModelSource } from '../kit/part.ts';

export default {
  build: (detail) => ({ item: coffee(detail) }),
  shading: 0,
} satisfies ModelSource;
