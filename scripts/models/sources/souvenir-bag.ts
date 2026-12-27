import { souvenirBag } from '../kit/keepsakes.ts';
import type { ModelSource } from '../kit/part.ts';

export default {
  build: (detail) => ({ item: souvenirBag(detail) }),
  shading: 0,
} satisfies ModelSource;
