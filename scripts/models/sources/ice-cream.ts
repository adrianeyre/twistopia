import { iceCream } from '../kit/food.ts';
import type { ModelSource } from '../kit/part.ts';

export default {
  build: (detail) => ({ item: iceCream(detail) }),
  shading: 0,
} satisfies ModelSource;
