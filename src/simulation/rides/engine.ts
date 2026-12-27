import type { DefinitionFor, EngineName } from '../content/schema.ts';
import type { Vector } from '../vector.ts';

/** How somebody holds themselves. Rendering turns each one into a full pose. */
export type Stance = 'stand' | 'walk' | 'sit' | 'astride' | 'saddle' | 'slide' | 'fly';

/** Where somebody is on a Ride, measured from the Ride's middle at ground level. */
export interface SeatPose {
  /** The seat under a sitting rider, or the floor under a standing one. */
  readonly position: Vector;
  readonly forward: Vector;
  readonly up: Vector;
  readonly stance: Stance;
  /** Metres walked, which times the steps of a walking rider. */
  readonly walked: number;
  /** On an inversion only: the level direction to face for a view that must not roll. */
  readonly calm?: Vector;
  /** For somebody getting in or out of a seat: from 0 for just standing up to 1 for seated. */
  readonly seated?: number;
  /** Radians above level that a rider looks by habit, such as up at a stage. */
  readonly gaze?: number;
  /** Where the seat would be if its platform stood still, for a view that must stay steady. */
  readonly rest?: Pick<SeatPose, 'position' | 'forward' | 'up'>;
}

/** Where one moving part of the model is. Parts with the same name are copies of one shape. */
export interface PartPose {
  readonly part: string;
  readonly position: Vector;
  /** Radians about the vertical axis, applied last. */
  readonly yaw: number;
  /** Radians about the part's own X axis, applied after `roll`. Positive lifts its front. */
  readonly pitch?: number;
  /** Radians about the part's own Z axis, applied first. */
  readonly roll: number;
}

/** A car that is steered, on the Ride's own ground. */
export interface DrivenCar {
  readonly x: number;
  readonly z: number;
  /** Radians. 0 faces -Z, and positive turns left. */
  readonly heading: number;
  /** Metres per second, forwards. */
  readonly speed: number;
  /** Speed that a bump has given it, which soon dies away. */
  readonly pushX: number;
  readonly pushZ: number;
  /** Metres along the course, or a driver's own number. Each engine decides. */
  readonly progress: number;
  /** Which way the driver is steering, from -1 for left to 1 for right. */
  readonly steer: number;
  /** A Visitor's plan, from 0 to 1. A new one is rolled now and then. */
  readonly mood: number;
}

/** How the Avatar is steering. Each is from -1 to 1. `ahead` is also up, for a car that can rise. */
export interface Steering {
  readonly right: number;
  readonly ahead: number;
}

/** What a Ride is doing that does not follow from its definition and the time alone. */
export interface RideLive {
  /** Counts the cars, or riders, that have set off. It lets one trip differ from the next. */
  readonly run?: number;
  /** The car that the Avatar has taken control of, by any seat in it, and its height from 0 to 1. */
  readonly lever?: { readonly seat: number; readonly value: number } | null;
  readonly cars?: readonly DrivenCar[] | null;
  /** Everybody on a `one-by-one` Ride. Only the page fills this in, for parts that go with them. */
  readonly trips?: readonly Trip[];
  /** Seconds that the whole Ride has been running, for riders who each have a time of their own. */
  readonly clock?: number;
}

/** One rider of a `one-by-one` Ride. */
export interface Trip {
  readonly run: number;
  readonly seconds: number;
}

/** A wall inside a Ride, before the Ride is turned. `x` and `z` are its middle. */
export interface Wall {
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
  readonly bottom: number;
  readonly top: number;
}

/** The inside of a Ride that people explore on foot. */
export interface Inside {
  readonly walls: readonly Wall[];
  readonly start: Vector;
  /** Which way to face at the start. */
  readonly forward: Vector;
  /** Going this near to the way out leaves the Ride. */
  readonly out: { readonly x: number; readonly z: number; readonly within: number };
  /**
   * The height of the floor. `from` is how high somebody is now, which tells floors apart. `clock`
   * is how long the Ride has been running, for floors that move. Without it they are level.
   */
  heightAt(x: number, z: number, from: number, clock?: number): number;
}

export type Flow = 'together' | 'one-by-one' | 'by-car';

/**
 * One kind of motion, shared by every Ride that uses it (ADR 0005). Motion depends only on the
 * definition and the time, so the Worker and the page always agree on where everything is.
 */
export interface RideEngine<E extends EngineName> {
  /**
   * `together`: everyone sets off and stops at once.
   * `one-by-one`: riders set off at intervals, and each has a time of their own.
   * `by-car`: cars set off at intervals, with the riders who are in them by then. The cars never
   * stop coming round, so the Ride looks the same after every `interval` as it did before.
   */
  readonly flow: Flow;
  /** Seconds between riders or cars setting off. Not used where everyone goes together. */
  interval(definition: DefinitionFor<E>): number;
  /**
   * For `one-by-one`: riders set off only on whole intervals since the park began. An empty beat
   * leaves a gap. Each run then shows which riders form a group.
   */
  readonly onBeat?: (definition: DefinitionFor<E>) => boolean;
  /** Seats in one car where the flow is `by-car`, and otherwise on the whole Ride. */
  seats(definition: DefinitionFor<E>): number;
  /** For `by-car`: how many cars there are. They set off in turn. */
  readonly cars?: (definition: DefinitionFor<E>) => number;
  /** For `by-car`: seconds before a car sets off during which people can get in. */
  readonly boarding?: (definition: DefinitionFor<E>) => number;
  /** Seconds from setting off to stopping. The longest, if they differ. */
  duration(definition: DefinitionFor<E>): number;
  /** Seconds that one run takes, for a `one-by-one` Ride where some take longer than others. */
  readonly runTime?: (definition: DefinitionFor<E>, run: number) => number;
  /** For `by-car`, `seconds` is below 0 while the car waits for its riders. */
  seatPose(definition: DefinitionFor<E>, seat: number, seconds: number, live?: RideLive): SeatPose;
  /** Every moving part. Parts that never move are left out. */
  parts(definition: DefinitionFor<E>, seconds: number, live?: RideLive): PartPose[];
  /** Lets the Avatar raise and lower its own car. */
  readonly lever?: {
    /** The height of a car that nobody controls, so that taking control never makes it jump. */
    start(definition: DefinitionFor<E>, seat: number, seconds: number): number;
    /** The share of its full height that a car can rise or fall in a second. */
    perSecond(definition: DefinitionFor<E>): number;
  };
  /** For cars that are steered. The Worker moves them, because they get in each other's way. */
  readonly drive?: {
    /** Puts the cars on their marks. */
    begin(definition: DefinitionFor<E>): readonly DrivenCar[];
    /** Whether somebody in this seat is the one who steers. These seats fill up first. */
    steers(definition: DefinitionFor<E>, seat: number): boolean;
    /**
     * Moves every car on by one step. `steering` is for the seat that the Avatar is in, and `taken`
     * lists every seat with somebody in it.
     */
    step(
      definition: DefinitionFor<E>,
      cars: readonly DrivenCar[],
      seconds: number,
      avatar: { readonly seat: number; readonly steering: Steering } | undefined,
      taken: readonly number[],
      roll: () => number,
    ): readonly DrivenCar[];
  };
  /** For a Ride that the Avatar walks round by itself. */
  readonly inside?: (definition: DefinitionFor<E>) => Inside;
  /** Walls inside the building, which a camera behind a rider must not pass through. */
  readonly walls?: (definition: DefinitionFor<E>) => readonly Wall[];
  /** Front and back seats, where the Ride has them. */
  readonly ends?: (definition: DefinitionFor<E>) => { front: number; back: number } | undefined;
  /** Problems that the schema alone cannot find. */
  problems(definition: DefinitionFor<E>): string[];
}

/** The area under a speed that eases up from 0 to 1, stays there, then eases back to 0. */
export function easedTravel(seconds: number, duration: number, ease: number): number {
  const time = Math.min(duration, Math.max(0, seconds));
  // The integral of smoothstep, 3t² - 2t³, is t³ - t⁴/2.
  const ramp = (t: number) => ease * (t ** 3 - t ** 4 / 2);
  if (time < ease) return ramp(time / ease);
  if (time <= duration - ease) return ease / 2 + time - ease;
  return duration - ease - ramp((duration - time) / ease);
}

export const smoothstep = (value: number): number => {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
};

/** Where each car of a `by-car` Ride has got to. */
export interface CarTime {
  readonly car: number;
  /** Which departure it is on, or is about to be. */
  readonly run: number;
  /** Seconds since it set off, or below 0 while it waits to. */
  readonly seconds: number;
}

/**
 * Finds every car of a `by-car` Ride. A lap takes `cars` times `interval`, and a car that has less
 * than `boarding` seconds of its lap left is back at the platform, waiting for its next riders.
 */
export function carTimes(
  seconds: number,
  { cars, interval, boarding }: { cars: number; interval: number; boarding: number },
): CarTime[] {
  const lap = cars * interval;
  return Array.from({ length: cars }, (_, car) => {
    const since = seconds - car * interval;
    const laps = Math.floor((since + boarding) / lap);
    return { car, run: car + laps * cars, seconds: since - laps * lap };
  });
}
