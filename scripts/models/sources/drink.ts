import { drink } from '../kit/food.ts';
import type { ModelSource } from '../kit/part.ts';

export default {
  build: (detail) => ({ item: drink(detail) }),
  shading: 0,
} satisfies ModelSource;
