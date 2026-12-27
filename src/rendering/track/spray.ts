import { Color, IcosahedronGeometry, InstancedMesh, Matrix4 } from 'three';
import type { TrackLayout } from '../../simulation/coaster/pieces.ts';
import type { Stretch } from '../../simulation/coaster/track.ts';
import type { TrackPiece } from '../../simulation/content/schema.ts';
import { materialFor } from '../models/materials.ts';
import { beside } from './shapes.ts';

/** Drops thrown up on both sides of a boat as it comes down into deep water. */

const DROPS = 72;
/** Seconds that one drop is in the air. */
const FLIGHT = 0.9;
/** Below this speed a boat only glides, in metres per second. */
const SLOWEST = 3;
/** The front of the boat, ahead of the middle of its first car, in metres. */
const BOW = 2;
const GRAVITY = 9.8;

const matrix = new Matrix4();

/** The same rough number for the same drop every time, from 0 to 1. */
const rough = (a: number, b: number): number => {
  const value = Math.sin(a * 91.7 + b * 47.3) * 24634.6345;
  return value - Math.floor(value);
};

export class Spray extends InstancedMesh {
  readonly #layout: TrackLayout;
  readonly #stretches: readonly Stretch[];
  #seconds = 0;
  /** How strong it is, from 0 to 1. It dies away after the boat has passed. */
  #strength = 0;

  constructor(layout: TrackLayout, pieces: readonly TrackPiece[]) {
    super(new IcosahedronGeometry(1, 0), materialFor('matte', false), DROPS);
    this.#layout = layout;
    this.#stretches = pieces.flatMap(({ kind }, index) => {
      const stretch = layout.pieces[index];
      return kind === 'brakes' && stretch ? [stretch] : [];
    });
    const colour = new Color('#eef8fb');
    for (let drop = 0; drop < DROPS; drop++) this.setColorAt(drop, colour);
    this.count = 0;
    this.frustumCulled = false;
  }

  /** With no seconds, as for a Player who asked for less motion, there is no spray at all. */
  update(seconds: number, train?: { readonly distance: number; readonly speed: number }): void {
    const bow = (train?.distance ?? 0) + BOW;
    const inside = this.#stretches.some(({ from, to }) => bow > from && bow < to + BOW);
    const wanted = train && inside && train.speed > SLOWEST ? Math.min(1, train.speed / 13) : 0;
    this.#strength += (wanted - this.#strength) * Math.min(1, seconds * 7);
    this.#seconds += seconds;
    if (seconds === 0 || this.#strength < 0.03 || !train) {
      this.count = 0;
      return;
    }
    const { frames, distances } = this.#layout;
    const index = distances.findIndex((distance) => distance >= bow);
    const frame = frames[Math.max(0, index)];
    if (!frame) return;
    const { forward } = frame;
    for (let drop = 0; drop < DROPS; drop++) {
      const turn = this.#seconds / FLIGHT + drop / DROPS;
      const [age, flight] = [(turn % 1) * FLIGHT, Math.floor(turn)];
      const side = drop % 2 === 0 ? 1 : -1;
      const push = this.#strength * (0.55 + rough(drop, flight) * 0.75);
      const out = 0.95 + age * push * 3.2;
      const up = 0.1 + age * push * 4.6 - (GRAVITY * age * age) / 2;
      const back = rough(flight, drop) * 3.4 - age * train.speed * 0.35;
      const { x, y, z } = beside(frame, side * out, 0);
      const size = 0.05 + rough(drop + 9, flight) * 0.09 * push;
      matrix
        .makeScale(size, size, size)
        .setPosition(x - forward.x * back, y + up, z - forward.z * back);
      this.setMatrixAt(drop, matrix);
    }
    this.count = DROPS;
    this.instanceMatrix.needsUpdate = true;
  }

  /** `InstancedMesh` frees only its own lists. */
  free(): void {
    this.geometry.dispose();
    this.dispose();
  }
}
