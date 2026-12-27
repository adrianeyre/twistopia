import type { EngineName, RideDefinition } from '../content/schema.ts';
import { armLifter } from './arm-lifter.ts';
import { bigWheel } from './big-wheel.ts';
import { carousel } from './carousel.ts';
import { dropTower } from './drop-tower.ts';
import { driving } from './driving.ts';
import { darkRide } from './dark-ride.ts';
import type {
  DrivenCar,
  Flow,
  Inside,
  PartPose,
  RideEngine,
  RideLive,
  SeatPose,
  Steering,
  Wall,
} from './engine.ts';
import { pendulum } from './pendulum.ts';
import { route } from './route.ts';
import { swing } from './swing.ts';
import { spinner } from './spinner.ts';
import { thrill } from './thrill.ts';
import { transport } from './transport.ts';
import { water } from './water.ts';
import { show } from './show.ts';
import { walkThrough } from './walk-through.ts';

const ENGINES: { readonly [E in EngineName]: RideEngine<E> } = {
  carousel,
  pendulum,
  route,
  'big-wheel': bigWheel,
  swing,
  'drop-tower': dropTower,
  spinner,
  'arm-lifter': armLifter,
  thrill,
  water,
  transport,
  driving,
  'dark-ride': darkRide,
  'walk-through': walkThrough,
  show,
};

/** A Ride's engine with its definition filled in. */
export interface Motion {
  readonly flow: Flow;
  readonly interval: number;
  readonly onBeat: boolean;
  readonly seats: number;
  readonly cars: number;
  readonly boarding: number;
  readonly duration: number;
  readonly ends: { readonly front: number; readonly back: number } | undefined;
  readonly inside: Inside | undefined;
  /** Walls that a camera behind a rider must not pass through. */
  readonly walls: readonly Wall[];
  readonly lever:
    { start(seat: number, seconds: number): number; readonly perSecond: number } | undefined;
  readonly drive:
    | {
        begin(): readonly DrivenCar[];
        steers(seat: number): boolean;
        step(
          cars: readonly DrivenCar[],
          seconds: number,
          avatar: { readonly seat: number; readonly steering: Steering } | undefined,
          taken: readonly number[],
          roll: () => number,
        ): readonly DrivenCar[];
      }
    | undefined;
  runTime(run: number): number;
  seatPose(seat: number, seconds: number, live?: RideLive): SeatPose;
  parts(seconds: number, live?: RideLive): PartPose[];
  problems(): string[];
}

function bind<E extends EngineName>(
  engine: RideEngine<E>,
  definition: RideDefinition & { engine: E },
): Motion {
  // The engine was looked up by the definition's own name for it, so the two always match.
  const own = definition as Parameters<RideEngine<E>['seats']>[0];
  const { flow, lever, drive } = engine;
  const cars = engine.cars?.(own) ?? 1;
  const duration = engine.duration(own);
  const room = engine.seats(own) * cars;
  return {
    flow,
    interval: engine.interval(own),
    onBeat: engine.onBeat?.(own) ?? false,
    seats: Math.min(engine.seats(own), definition.capacity),
    cars,
    boarding: engine.boarding?.(own) ?? 0,
    duration,
    ends: engine.ends?.(own),
    inside: engine.inside?.(own),
    walls: engine.walls?.(own) ?? [],
    lever: lever && {
      start: (seat, seconds) => lever.start(own, seat, seconds),
      perSecond: lever.perSecond(own),
    },
    drive: drive && {
      begin: () => drive.begin(own),
      steers: (seat) => drive.steers(own, seat),
      step: (now, seconds, avatar, taken, roll) =>
        drive.step(own, now, seconds, avatar, taken, roll),
    },
    runTime: (run) => engine.runTime?.(own, run) ?? duration,
    seatPose: (seat, seconds, live) => engine.seatPose(own, seat, seconds, live),
    parts: (seconds, live) => engine.parts(own, seconds, live),
    problems: () => [
      ...(room < definition.capacity
        ? [`capacity is ${definition.capacity}, but there is room for ${room}`]
        : []),
      ...(flow === 'by-car' ? carProblems(engine.interval(own), cars, engine, own) : []),
      ...engine.problems(own),
    ],
  };
}

/** Every car has to be back, empty and boarding again in time for its next departure. */
function carProblems<E extends EngineName>(
  interval: number,
  cars: number,
  engine: RideEngine<E>,
  own: Parameters<RideEngine<E>['seats']>[0],
): string[] {
  const boarding = engine.boarding?.(own) ?? 0;
  const problems: string[] = [];
  if (Math.abs(interval * 60 - Math.round(interval * 60)) > 1e-6) {
    problems.push('the interval must be a whole number of steps, which are 1/60 of a second');
  }
  if (boarding <= 0 || boarding > interval) {
    problems.push('the time to board must be above 0, and no longer than the interval');
  }
  if (engine.duration(own) + boarding > cars * interval + 1e-6) {
    problems.push('a car would not be back in time for its next riders');
  }
  return problems;
}

const known = new WeakMap<RideDefinition, Motion>();

export function motionOf(definition: RideDefinition): Motion {
  let motion = known.get(definition);
  if (!motion) {
    motion = bind(ENGINES[definition.engine] as RideEngine<EngineName>, definition);
    known.set(definition, motion);
  }
  return motion;
}
