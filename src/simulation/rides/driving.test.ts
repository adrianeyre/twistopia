import { describe, expect, it } from 'vitest';
import { RIDES, rideDefinition } from '../content/catalogue.ts';
import type { DefinitionFor } from '../content/schema.ts';
import { nextRandom } from '../random.ts';
import { deserialise, serialise } from '../save.ts';
import type { ParkState } from '../state.ts';
import { at, build, connect, lineOf, newPark, run, runUntil, send } from '../testing/parks.ts';
import { distance } from '../vector.ts';
import { endsOf, gapBetween } from './bumping.ts';
import { courseOf, wrapAngle } from './course.ts';
import type { DrivenCar, Steering } from './engine.ts';
import { motionOf } from './engines.ts';

type Definition = DefinitionFor<'driving'>;

const DRIVING = RIDES.filter((ride): ride is Definition => ride.engine === 'driving');
const named = DRIVING.map((ride) => [ride.name, ride] as const);
const ride = (id: string) => rideDefinition(id) as Definition;

const seatsOf = ({ motion }: Definition) => motion.car.seats.length;
const bumperOf = ({ motion: { car } }: Definition) => ({
  half: (car.length - car.width) / 2,
  radius: car.width / 2,
});

interface Drive {
  readonly definition: Definition;
  readonly from?: readonly DrivenCar[];
  readonly seed?: number;
  /** Cars with a Visitor at the wheel. Left out, every car has one. */
  readonly drivers?: readonly number[];
  /** What the Avatar does. It sits in the first car. */
  readonly keys?: (seconds: number) => Steering;
  readonly each?: (
    cars: readonly DrivenCar[],
    seconds: number,
    before: readonly DrivenCar[],
  ) => void;
}

/** Drives one whole ride, and returns where the cars stop. */
function drive({ definition, from, seed = 5, drivers, keys, each }: Drive): readonly DrivenCar[] {
  const { drive: engine } = motionOf(definition);
  if (!engine) throw new Error('It cannot be driven');
  let cars = from ?? engine.begin();
  let random = seed;
  const roll = () => {
    const next = nextRandom(random);
    random = next.state;
    return next.value;
  };
  const taken = (drivers ?? cars.map((_, index) => index)).map((car) => car * seatsOf(definition));
  for (let step = 1; step <= definition.duration * 60; step++) {
    const before = cars;
    const avatar = keys && { seat: 0, steering: keys(step / 60) };
    cars = engine.step(cars, step / 60, avatar, taken, roll);
    each?.(cars, step / 60, before);
  }
  return cars;
}

/** How far a car is past the edge of the ground, or below 0 inside it. */
function pastEdge({ motion, ...rest }: Definition, car: DrivenCar): number {
  const { half, radius } = bumperOf({ motion, ...rest });
  const { ground } = motion;
  return Math.max(
    ...endsOf(car, half).map(([x, z]) => {
      if (ground.kind === 'course') {
        const { right } = courseOf(ground).nearest(x, z, car.progress);
        return Math.abs(right) + radius - ground.width / 2;
      }
      return Math.max(
        Math.abs(x) + radius - ground.halfWidth,
        Math.abs(z) + radius - ground.halfDepth,
      );
    }),
  );
}

/** Checks everything that must be true of every step, whoever is driving. */
function expectTidy(definition: Definition) {
  const { half, radius } = bumperOf(definition);
  return (cars: readonly DrivenCar[], _: number, before: readonly DrivenCar[]) => {
    let [closest, furthest, fastest, sharpest] = [Infinity, -Infinity, 0, 0];
    cars.forEach((car, index) => {
      const was = before[index] as DrivenCar;
      for (const other of cars.slice(index + 1)) {
        closest = Math.min(closest, gapBetween(car, other, half).distance - 2 * radius);
      }
      furthest = Math.max(furthest, pastEdge(definition, car));
      fastest = Math.max(fastest, Math.hypot(car.x - was.x, car.z - was.z) * 60);
      sharpest = Math.max(sharpest, Math.abs(wrapAngle(car.heading - was.heading)) * 60);
    });
    expect(closest).toBeGreaterThanOrEqual(-1e-9);
    expect(furthest).toBeLessThan(0.1);
    expect(fastest).toBeLessThan(definition.motion.topSpeed * 2.5);
    expect(sharpest).toBeLessThan(5);
  };
}

/** Somebody who presses keys without any sense at all. */
const wild =
  (kind: number) =>
  (seconds: number): Steering => ({
    right: [1, -1, Math.sign(Math.sin(seconds * 1.7)), Math.sign(Math.sin(seconds * 9))][kind] ?? 0,
    ahead: [1, 1, Math.sign(Math.cos(seconds * 0.6)), -1][kind] ?? 0,
  });

describe.each(named)('%s', (_, definition) => {
  it('fits its definition', () => {
    expect(motionOf(definition).problems()).toEqual([]);
  });

  it('keeps cars apart and on the ground, and brings all of them to a stop', () => {
    let cars: readonly DrivenCar[] | undefined;
    // One ride after another, each from where the last one ended.
    for (const seed of [1, 2, 3]) {
      cars = drive({ definition, seed, each: expectTidy(definition), ...(cars && { from: cars }) });
      for (const car of cars) expect([car.speed, car.pushX, car.pushZ]).toEqual([0, 0, 0]);
    }
  });

  it.each([0, 1, 2, 3])('puts up with an Avatar who drives badly (%i)', (kind) => {
    const cars = drive({ definition, keys: wild(kind), each: expectTidy(definition) });
    for (const car of cars) expect([car.speed, car.pushX, car.pushZ]).toEqual([0, 0, 0]);
  });

  it('gives the same result every time', () => {
    const [a, b, other] = [9, 9, 10].map((seed) => {
      const trail: number[] = [];
      drive({
        definition,
        seed,
        keys: wild(2),
        each: (cars) => trail.push(...cars.map(({ x, z }) => x * 7 + z)),
      });
      return trail;
    });
    expect(a).toEqual(b);
    expect(a).not.toEqual(other);
  });

  it('is steered by the Avatar', () => {
    /** Metres that the first car ends up to the right of where it would have been. */
    const pathWith = (right: number) => {
      const path: DrivenCar[] = [];
      drive({
        definition,
        keys: () => ({ right, ahead: 1 }),
        each: (cars, seconds) => void (seconds < 4 && path.push(cars[0] as DrivenCar)),
      });
      return path;
    };
    const [left, right] = [pathWith(-1), pathWith(1)];
    const [a, b] = [left[25], right[25]] as [DrivenCar, DrivenCar];
    expect(wrapAngle(a.heading - b.heading)).toBeGreaterThan(0.05);
    expect(a.steer).toBe(-1);
    expect(b.steer).toBe(1);
  });

  it('moves smoothly between the seat and the parts that are drawn', () => {
    const motion = motionOf(definition);
    const seats = seatsOf(definition);
    drive({
      definition,
      each: (cars, seconds) => {
        if (Math.round(seconds * 60) % 120 !== 0) return;
        const bodies = motion.parts(seconds, { cars }).filter(({ part }) => part.startsWith('car'));
        expect(bodies).toHaveLength(cars.length);
        bodies.forEach(({ position }, car) => {
          const place = definition.motion.car.seats[0] ?? { x: 0, y: 0, z: 0 };
          const seat = motion.seatPose(car * seats, seconds, { cars });
          expect(distance(seat.position, position)).toBeCloseTo(
            Math.hypot(place.x, place.y, place.z),
            6,
          );
        });
      },
    });
  });
});

describe('an open floor', () => {
  const dodgems = ride('dodgems');

  it('has cars that bump, and bounce back', () => {
    let hardest = 0;
    drive({
      definition: dodgems,
      each: (cars) => {
        for (const { pushX, pushZ } of cars) hardest = Math.max(hardest, Math.hypot(pushX, pushZ));
      },
    });
    expect(hardest).toBeGreaterThan(2);
  });

  it('leaves an empty car alone until somebody bumps it', () => {
    const start = motionOf(dodgems).drive?.begin() ?? [];
    let moved = 0;
    const cars = drive({ definition: dodgems, drivers: [0, 1, 2, 3, 4, 5, 6] });
    cars.slice(7).forEach((car, index) => {
      const mark = start[index + 7] as DrivenCar;
      expect(car.heading).toBe(mark.heading);
      expect(car.mood).toBe(0);
      moved += Math.hypot(car.x - mark.x, car.z - mark.z);
    });
    expect(moved).toBeGreaterThan(1);
  });

  it('lets the Avatar go backwards, and stand still', () => {
    let car: DrivenCar | undefined;
    const watch = (cars: readonly DrivenCar[], seconds: number) => {
      if (seconds <= 2) car = cars[0];
    };
    drive({ definition: dodgems, drivers: [0], keys: () => ({ right: 0, ahead: 0 }), each: watch });
    expect(car).toMatchObject({ x: -7.5, z: 4.6, speed: 0 });
    const inOpen = (motionOf(dodgems).drive?.begin() ?? []).map((mark, index) =>
      index === 0 ? { ...mark, z: 0 } : mark,
    );
    const keys = () => ({ right: 0, ahead: -1 });
    drive({ definition: dodgems, from: inOpen, drivers: [0], keys, each: watch });
    expect(car?.z).toBeGreaterThan(1);
  });
});

describe('a road', () => {
  const karts = ride('go-karts');
  const tractors = ride('tractor-trail');

  /** How many times each car crosses the line, and how often one passes another. */
  function count(definition: Definition, options: Partial<Drive> = {}) {
    const { length } = courseOf(definition.motion.ground as never);
    const laps = (motionOf(definition).drive?.begin() ?? []).map(() => 0);
    let passes = 0;
    const cars = drive({
      definition,
      ...options,
      each: (now, seconds, before) => {
        options.each?.(now, seconds, before);
        now.forEach((car, index) => {
          const was = before[index] as DrivenCar;
          if (car.progress > 0 && was.progress <= 0) laps[index] = (laps[index] ?? 0) + 1;
          else if (Math.floor(car.progress / length) > Math.floor(was.progress / length)) {
            laps[index] = (laps[index] ?? 0) + 1;
          }
          now.slice(index + 1).forEach((other, next) => {
            const old = before[index + 1 + next] as DrivenCar;
            const isSame = Math.abs(car.progress - was.progress) < 1;
            const isOtherSame = Math.abs(other.progress - old.progress) < 1;
            if (!isSame || !isOtherSame) return;
            if (was.progress > old.progress !== car.progress > other.progress) passes++;
          });
        });
      },
    });
    return { cars, laps, passes };
  }

  it.each([karts, tractors])('brings every car back to a mark, and never jumps: $name', (ride) => {
    const marks = motionOf(ride).drive?.begin() ?? [];
    const cars = drive({ definition: ride, each: expectTidy(ride) });
    const taken = cars.map((car) =>
      marks.findIndex((mark) => Math.hypot(mark.x - car.x, mark.z - car.z) < 0.001),
    );
    expect([...taken].sort((a, b) => a - b)).toEqual(marks.map((_, index) => index));
    cars.forEach((car, index) => {
      expect(wrapAngle(car.heading - (marks[taken[index] as number]?.heading ?? 9))).toBeCloseTo(0);
    });
  });

  it('has room for karts to overtake on several laps', () => {
    const { laps, passes } = count(karts);
    expect(Math.min(...laps)).toBeGreaterThanOrEqual(3);
    expect(passes).toBeGreaterThan(2);
  });

  it('gets a fast Avatar in front', () => {
    const { laps } = count(karts, { keys: () => ({ right: 0, ahead: 1 }) });
    expect(laps[0]).toBeGreaterThanOrEqual(3);
  });

  it.each([[[0, 2, 5]], [[7]], [[1, 2, 3, 4, 6, 7]], [[0]]])(
    'leaves empty karts on their marks, and drives past them: %j',
    (drivers) => {
      const marks = motionOf(karts).drive?.begin() ?? [];
      const cars = drive({ definition: karts, drivers, each: expectTidy(karts) });
      cars.forEach((car, index) => {
        if (!drivers.includes(index)) expect(car).toEqual(marks[index]);
        else expect(car.speed).toBe(0);
        const isOnMark = marks.some(({ x, z }) => Math.hypot(x - car.x, z - car.z) < 0.001);
        expect(isOnMark).toBe(true);
      });
    },
  );

  it('keeps tractors in line, and lets the Avatar steer only a little', () => {
    const { ground } = tractors.motion;
    if (ground.kind !== 'course') throw new Error('It has no road');
    let furthest = 0;
    const { laps, passes } = count(tractors, {
      keys: wild(2),
      each: ([car]) => {
        if (!car) return;
        const { right } = courseOf(ground).nearest(car.x, car.z, car.progress);
        furthest = Math.max(furthest, Math.abs(right));
      },
    });
    expect(passes).toBe(0);
    expect(new Set(laps)).toEqual(new Set([1]));
    expect(furthest).toBeGreaterThan(0.2);
    expect(furthest).toBeLessThan(0.7);
  });

  it('is refused if it is too tight, too short, or leaves no time to come back', () => {
    const change = (
      edit: (ground: Extract<Definition['motion']['ground'], { kind: 'course' }>) => void,
    ) => {
      const copy = structuredClone(karts);
      if (copy.motion.ground.kind === 'course') edit(copy.motion.ground);
      return motionOf(copy).problems().join();
    };
    expect(change((ground) => ((ground.corners[4] as { radius: number }).radius = 1))).toMatch(
      /tight/,
    );
    expect(change((ground) => ((ground.corners[2] as { radius: number }).radius = 9))).toMatch(
      /short/,
    );
    expect(change((ground) => (ground.home = 8))).toMatch(/home must be/);
    expect(change((ground) => (ground.grid.apart = 1))).toMatch(/too close/);
    expect(change((ground) => (ground.grid.right = 2))).toMatch(/off the road/);
  });
});

describe('in a park', () => {
  function open(definition: string): { state: ParkState; id: number } {
    const state = newPark();
    send(state, {
      type: 'layPath',
      kind: 'path',
      level: 0,
      tiles: lineOf([32, 63], [32, 57], [12, 57]),
    });
    const id = build(state, { kind: 'ride', definition }, at(18, 46));
    connect(state, id, 3);
    send(state, { type: 'setOpen', id, open: true });
    send(state, { type: 'setParkOpen', open: true });
    return { state, id };
  }

  it.each(named)(
    '%s is the same from the same commands, even after saving mid-ride',
    (_, { id: name }) => {
      const { state, id } = open(name);
      send(state, { type: 'joinQueue', id, seat: 'front' });
      expect(runUntil(state, () => state.attractions[id]?.phase === 'running', 300)).toBe(true);
      // The Player always gets a wheel.
      const seat = state.avatar.status === 'riding' ? state.avatar.seat : -1;
      expect(motionOf(rideDefinition(name)).drive?.steers(seat)).toBe(true);
      run(state, 9);
      send(state, { type: 'steerRide', right: 1, ahead: 1 });
      run(state, 2);
      const copy = deserialise(serialise(state));
      expect(copy).toEqual(state);
      for (const each of [state, copy]) {
        run(each, 5);
        send(each, { type: 'steerRide', right: -1, ahead: 1 });
        run(each, 8);
      }
      expect(copy).toEqual(state);
      expect(copy.attractions[id]?.cars?.some(({ speed }) => speed > 0.5)).toBe(true);
    },
  );

  it('carries on without an Avatar who gets off part-way round', () => {
    const { state, id } = open('go-karts');
    send(state, { type: 'joinQueue', id, seat: 'front' });
    expect(runUntil(state, () => state.attractions[id]?.phase === 'running', 300)).toBe(true);
    run(state, 12);
    send(state, { type: 'skipRide' });
    const cycles = () => state.attractions[id]?.cycles ?? 0;
    const before = cycles();
    expect(runUntil(state, () => cycles() > before, 100)).toBe(true);
    const marks = motionOf(rideDefinition('go-karts')).drive?.begin() ?? [];
    for (const car of state.attractions[id]?.cars ?? []) {
      expect(marks.some(({ x, z }) => Math.hypot(x - car.x, z - car.z) < 0.001)).toBe(true);
    }
  });
});

describe('settings that some grounds and cars have', () => {
  const dodgems = ride('dodgems');
  const change = (edit: (copy: Definition) => void) => {
    const copy = structuredClone(dodgems);
    edit(copy);
    return copy;
  };
  const arm = {
    part: 'arm',
    keys: [{ at: 0, x: 0, y: 1, z: -0.5 }],
    moves: [{ kind: 'rock' as const, axis: 'x' as const, amount: 10, period: 5 }],
  };

  it('lets pushes last longer on a slippery floor', () => {
    const pushed = (definition: Definition) => {
      let total = 0;
      drive({
        definition,
        each: (cars) => {
          for (const { pushX, pushZ } of cars) total += Math.hypot(pushX, pushZ);
        },
      });
      return total;
    };
    const icy = change(({ motion: { ground } }) => {
      if (ground.kind === 'arena') Object.assign(ground, { bounce: 1, fade: 0.9 });
    });
    expect(pushed(icy)).toBeGreaterThan(pushed(dodgems) * 1.3);
  });

  it('carries fittings along with each car, and leaves things beside the ground alone', () => {
    const fitted = change(({ motion }) => {
      motion.car.fittings = [arm];
      motion.actors = [{ ...arm, part: 'crane' }];
    });
    const motion = motionOf(fitted);
    expect(motion.problems()).toEqual([]);
    const parts = motion.parts(7);
    const cars = parts.filter(({ part }) => part.startsWith('car'));
    const arms = parts.filter(({ part }) => part === 'arm');
    expect(arms).toHaveLength(cars.length);
    arms.forEach(({ position }, index) => {
      expect(distance(position, cars[index]?.position ?? position)).toBeCloseTo(Math.hypot(1, 0.5));
    });
    expect(parts.filter(({ part }) => part === 'crane')).toHaveLength(1);
  });

  it('refuses a fitting that would jump between one ride and the next', () => {
    const odd = change(({ motion }) => {
      motion.car.fittings = [{ ...arm, moves: [{ ...arm.moves[0], period: 7 } as never] }];
    });
    expect(motionOf(odd).problems().join()).toMatch(/stop in the middle/);
  });

  it('sits riders astride where there is a saddle', () => {
    const saddled = change(({ motion }) => void (motion.car.astride = true));
    expect(motionOf(saddled).seatPose(0, 0).stance).toBe('saddle');
    expect(motionOf(dodgems).seatPose(0, 0).stance).toBe('sit');
  });
});
