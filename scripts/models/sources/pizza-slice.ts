import type { ModelSource } from '../kit/part.ts';
import { pizzaSlice } from '../kit/snacks.ts';

export default {
  build: (detail) => ({ item: pizzaSlice(detail) }),
  shading: 0,
} satisfies ModelSource;
