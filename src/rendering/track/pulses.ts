import { InstancedBufferAttribute } from 'three';
import type { InstancedMesh } from 'three';
import { Timbers } from './timbers.ts';
import type { TimberShape } from './timbers.ts';
import type { Vector } from '../../simulation/vector.ts';

/** Seconds between one glow and the next at any one place. Slow, so that nothing ever flashes. */
const PERIOD = 2.4;
/** Metres between one bright patch and the next. */
const WAVE = 14;

/** Lights along a launch, in which a soft glow travels the way that the train goes. */
export class Pulses {
  readonly #timbers: Timbers;
  /** How far along the track each one is. */
  readonly #places: number[] = [];
  #mesh: InstancedMesh | undefined;
  #colours: Float32Array | undefined;
  #seconds = 0;

  constructor(shape: TimberShape) {
    this.#timbers = new Timbers(shape, 0);
  }

  bar(
    distance: number,
    from: Vector,
    to: Vector,
    width: number,
    height: number,
    colour: string,
    face?: Vector,
  ): void {
    this.#timbers.bar(from, to, width, height, colour, face);
    while (this.#places.length < this.#timbers.count) this.#places.push(distance);
  }

  build(): InstancedMesh | undefined {
    if (this.#places.length === 0) return undefined;
    this.#mesh = this.#timbers.build('glow');
    this.#colours = Float32Array.from(this.#mesh.instanceColor?.array ?? []);
    this.update(0);
    return this.#mesh;
  }

  /** Pass 0 to hold the glow still. */
  update(seconds: number): void {
    const { instanceColor } = this.#mesh ?? {};
    const colours = this.#colours;
    if (!(instanceColor instanceof InstancedBufferAttribute) || !colours) return;
    this.#seconds = (this.#seconds + seconds) % PERIOD;
    this.#places.forEach((place, index) => {
      const phase = (place / WAVE - this.#seconds / PERIOD) * Math.PI * 2;
      const light = 0.55 + 0.45 * Math.cos(phase);
      instanceColor.setXYZ(
        index,
        (colours[index * 3] ?? 0) * light,
        (colours[index * 3 + 1] ?? 0) * light,
        (colours[index * 3 + 2] ?? 0) * light,
      );
    });
    instanceColor.needsUpdate = true;
  }
}
