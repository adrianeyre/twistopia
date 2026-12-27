import { gapBetween } from '../simulation/rides/bumping.ts';
import type { Bumper } from '../simulation/rides/bumping.ts';
import type { DrivenCar } from '../simulation/rides/engine.ts';

/** Keeps the score while the Avatar drives a Dodgem. */

export const DODGEMS = { hit: 10, struck: 5 } as const;
export const DODGEMS_RULES =
  'Bump other cars with your front for 10 points. Being bumped loses 5, unless games are gentle.';

/** Closer than this, two bumpers are touching, in metres. */
const TOUCH = 0.1;
/** They must be this far apart before they can bump again. */
const CLEAR = 0.45;
/** How directly a car must be in front to count as a hit. */
const IN_FRONT = 0.55;
/** Metres per second that a car must be going for a bump to count. */
const MOVING = 0.4;

export type Bump = 'hit' | 'struck';

export class BumpScore {
  score = 0;
  hits = 0;
  readonly #touching = new Set<number>();

  /** Looks at the cars in one frame. Returns the newest bump, if there was one. */
  watch(
    own: number,
    cars: readonly DrivenCar[],
    { half, radius }: Bumper,
    isGentle: boolean,
  ): Bump | undefined {
    const car = cars[own];
    if (!car) return undefined;
    let newest: Bump | undefined;
    cars.forEach((other, index) => {
      if (index === own) return;
      const { distance, x, z } = gapBetween(car, other, half);
      const apart = distance - 2 * radius;
      if (apart > CLEAR) this.#touching.delete(index);
      if (apart > TOUCH || this.#touching.has(index)) return;
      this.#touching.add(index);
      // `x` and `z` point from the other car to this one.
      const ahead = Math.sin(car.heading) * x + Math.cos(car.heading) * z;
      const isHit = ahead > IN_FRONT && car.speed > MOVING;
      const theirs = -(Math.sin(other.heading) * x + Math.cos(other.heading) * z);
      if (isHit) {
        this.score += DODGEMS.hit;
        this.hits++;
        newest = 'hit';
      } else if (theirs > IN_FRONT && other.speed > MOVING) {
        if (!isGentle) this.score = Math.max(0, this.score - DODGEMS.struck);
        newest = 'struck';
      }
    });
    return newest;
  }
}
