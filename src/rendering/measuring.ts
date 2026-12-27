import type { Camera, WebGLRenderer } from 'three';
import type { ParkSession } from '../session/park-session.ts';
import type { World } from './park/world.ts';

/** What `pnpm run benchmark`, and tests that use the mouse, read from the page. */
export interface Measured {
  readonly session: ParkSession;
  readonly world: World;
  readonly gl: WebGLRenderer;
  readonly camera: Camera;
}
declare global {
  interface Window {
    measured?: Measured;
  }
}

/** True on an address that ends in `?measure`, which no Player ever sees. */
export const isMeasuring = (): boolean => new URLSearchParams(location.search).has('measure');
