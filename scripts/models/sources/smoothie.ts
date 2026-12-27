import type { ModelSource } from '../kit/part.ts';
import { smoothie } from '../kit/snacks.ts';

export default {
  build: (detail) => ({ item: smoothie(detail) }),
  shading: 0,
} satisfies ModelSource;
