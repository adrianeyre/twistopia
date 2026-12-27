import { describe, expect, it } from 'vitest';
import { RIDES, rideDefinition } from '../content/catalogue.ts';
import type { DefinitionFor } from '../content/schema.ts';
import type { Tile } from '../grid.ts';
import { distance } from '../vector.ts';
import { carTimes } from './engine.ts';
import { motionOf } from './engines.ts';
import { pylonsOf } from './pylons.ts';
import { carAt, routeOf, routeProblem, trackFrame, transport } from './transport.ts';
import { layWay } from './way.ts';

type Transport = DefinitionFor<'transport'>;
const rides = RIDES.filter((ride): ride is Transport => ride.engine === 'transport');
const withCourse = (ride: Transport, course: readonly Tile[]): Transport => ({
  ...ride,
  motion: { ...ride.motion, course: [...course] },
});

/** Always the same numbers, so that a failure can be found again. */
function rolls(seed: number): () => number {
  let value = seed;
  return () => {
    value = Math.imul(value ^ (value >>> 15), 0x2c1b3c6d) + 0x9e3779b9;
    return ((value ^ (value >>> 13)) >>> 0) / 4294967296;
  };
}

/** Many routes that a Player might draw, of every length that is allowed. */
function routes(ride: Transport): Transport[] {
  const { size, motion } = ride;
  const { leaves, limits } = motion;
  const found: Transport[] = [];
  for (let seed = 1; seed < 400 && found.length < 30; seed++) {
    const roll = rolls(seed);
    const count = 2 + Math.floor(roll() * (limits.corners - 2));
    const [wide, deep] = [6 + roll() * 22, 6 + roll() * 22];
    // Round the back of the station in a rough oval.
    const course = Array.from({ length: count }, (_, index) => {
      const turn = (index / Math.max(1, count - 1)) * Math.PI;
      const out = 0.85 + roll() * 0.3;
      return {
        x: Math.round(size.width / 2 + Math.cos(turn) * wide * out),
        z: Math.round(leaves.z - 3 - Math.sin(turn) * deep * out),
      };
    });
    const drawn = withCourse(ride, course);
    if (!routeProblem(drawn)) found.push(drawn);
  }
  return found;
}

/** The middles of every car of every train at one moment, each with its half length. */
const trainsAt = (ride: Transport, time: number) => {
  const { trains, interval } = routeOf(ride);
  const { boarding, train } = ride.motion;
  return carTimes(time, { cars: trains, interval, boarding }).map(({ seconds }) =>
    train.map(({ length }, car) => ({ at: carAt(ride, seconds, car).at, half: length / 2 })),
  );
};

describe('Rides that travel round the park', () => {
  it('are the ten in the plan', () => {
    expect(rides.map(({ id }) => id).sort()).toEqual([
      'airship-line',
      'cable-cars',
      'chairlift',
      'land-train',
      'monorail',
      'paddle-steamer',
      'park-railway',
      'sky-pedals',
      'tram',
      'vintage-cars',
    ]);
  });

  it('turn their wheels as far as they go, and have them back in place after a lap', () => {
    const cars = rides.find(({ id }) => id === 'vintage-cars');
    if (!cars) throw new Error('There are no cars');
    const { table, circuit, trains, interval } = routeOf(cars);
    const wheel = (time: number) => {
      const parts = transport.parts(cars, time).filter(({ part }) => part === 'wheel');
      const pose = parts[0];
      if (!pose) throw new Error('It has no wheels');
      return pose;
    };
    const radius = cars.motion.wheels?.[0]?.radius ?? 0;
    const start = table.when(circuit.length / 3);
    const gone = table.at(start + 0.1) - table.at(start);
    const turned = Math.abs((wheel(start + 0.1).pitch ?? 0) - (wheel(start).pitch ?? 0));
    expect(gone).toBeGreaterThan(0.1);
    // Pitch folds back at the top and the bottom, so it is never more than the wheel has turned.
    expect(turned).toBeLessThan((gone / radius) * 1.05);
    expect(turned).toBeGreaterThan(0);
    const [first, last] = [wheel(3), wheel(3 + trains * interval)];
    expect(first.pitch).toBeCloseTo(last.pitch ?? 0, 6);
  });

  it('are on the ground, on posts or in the air', () => {
    const pylons = (id: string) => {
      const ride = rides.find((each) => each.id === id);
      if (!ride) throw new Error(`${id} has gone`);
      return pylonsOf(layWay(ride));
    };
    for (const id of ['park-railway', 'vintage-cars', 'tram', 'paddle-steamer']) {
      expect(pylons(id)).toEqual([]);
    }
    for (const { foot, top } of pylons('sky-pedals')) {
      expect(Math.hypot(foot.x - top.x, foot.z - top.z)).toBeLessThan(0.01);
    }
    const beacons = pylons('airship-line');
    expect(beacons.length).toBeGreaterThan(4);
    for (const { foot, top } of beacons) {
      expect(Math.hypot(foot.x - top.x, foot.z - top.z)).toBeGreaterThan(3);
    }
  });
});

describe.each(rides)('$name', (ride) => {
  const drawn = [ride, ...routes(ride)];

  it('goes out from the station, all the way round and back to it', () => {
    for (const each of drawn) {
      const { circuit, table } = routeOf(each);
      const [start, end] = [carAt(each, 0, 0), carAt(each, table.duration, 0)];
      expect(distance(start.at, end.at)).toBeLessThan(0.02);
      expect(distance(start.z, end.z)).toBeLessThan(0.02);
      expect(table.at(table.duration)).toBeCloseTo(circuit.length, 3);
      const away = Array.from({ length: 50 }, (_, index) => {
        const { at } = carAt(each, (index / 50) * table.duration, 0);
        return Math.hypot(at.x, at.z);
      });
      expect(Math.max(...away)).toBeGreaterThan((ride.size.width * 3) / 2 + 3);
    }
  });

  it('has a choice of routes, with more trains on the long ones', () => {
    expect(drawn.length).toBeGreaterThan(12);
    const byLength = drawn.map(routeOf).sort((a, b) => a.circuit.length - b.circuit.length);
    const [short, long] = [byLength[0], byLength.at(-1)];
    expect(long?.circuit.length).toBeGreaterThan((short?.circuit.length ?? 0) * 1.5);
    expect(long?.trains).toBeGreaterThanOrEqual(short?.trains ?? 0);
  });

  it('never lets two trains touch, whatever route the Player draws', () => {
    for (const each of drawn) {
      const { interval, trains, gap, trainLength } = routeOf(each);
      expect(gap).toBeGreaterThan(trains > 1 ? trainLength + 1 - 1e-6 : 0);
      // The pattern repeats after one interval, so that is all there is to look at.
      for (let time = 0; time < interval; time += 0.2) {
        const all = trainsAt(each, time);
        all.forEach((train, index) => {
          for (const other of all.slice(index + 1)) {
            for (const a of train) {
              for (const b of other) {
                expect(distance(a.at, b.at)).toBeGreaterThan(a.half + b.half + 0.1);
              }
            }
          }
        });
      }
    }
  });

  it('keeps every car on the track by itself', () => {
    for (const each of drawn.slice(0, 8)) {
      const route = routeOf(each);
      const { train } = each.motion;
      for (let time = 0; time < route.table.duration; time += 0.5) {
        train.forEach(({ behind, wheelbase }, car) => {
          const { at, z } = carAt(each, time, car);
          for (const end of [-1, 1]) {
            const wheel = {
              x: at.x - (z.x * end * wheelbase) / 2,
              y: at.y - (z.y * end * wheelbase) / 2,
              z: at.z - (z.z * end * wheelbase) / 2,
            };
            const place = route.table.at(time) - behind + (end * wheelbase) / 2;
            expect(distance(wheel, trackFrame(route, place).at)).toBeLessThan(0.12);
          }
        });
      }
    }
  });

  it('looks the same after every lap, and moves with no jumps', () => {
    for (const each of drawn.slice(0, 6)) {
      const motion = motionOf(each);
      const lap = motion.interval * motion.cars;
      const [now, later] = [motion.parts(3.3), motion.parts(3.3 + lap)];
      now.forEach(({ position }, index) => {
        expect(distance(position, later[index]?.position ?? position)).toBeLessThan(1e-4);
      });
      const { open } = each.motion.speed;
      for (let time = -each.motion.boarding; time < transport.duration(each); time += 0.1) {
        const [a, b] = [motion.seatPose(0, time), motion.seatPose(0, time + 0.1)];
        expect(distance(a.position, b.position)).toBeLessThan(open * 0.1 * 1.6);
      }
    }
  });
});

describe('the limits of a route', () => {
  const railway = rideDefinition('park-railway');
  if (railway.engine !== 'transport') throw new Error('It is not on rails');
  const problem = (course: readonly Tile[]) => routeProblem(withCourse(railway, course));

  it.each([
    ['no corners', [], /at least one corner/],
    [
      'too many corners',
      Array.from({ length: 13 }, (_, index) => ({ x: 20 - index * 2, z: -20 })),
      /12 corners at most/,
    ],
    [
      'too long a way',
      [
        { x: 40, z: 0 },
        { x: 40, z: -40 },
        { x: -35, z: -40 },
        { x: -35, z: 0 },
      ],
      /longest allowed is 420 m/,
    ],
    [
      'too tight a bend',
      [
        { x: 8, z: -8 },
        { x: 3, z: -8 },
        { x: 3, z: -7 },
        { x: -3, z: -8 },
      ],
      /too tight/,
    ],
    [
      'a way through its own station',
      [
        { x: 10, z: 8 },
        { x: 10, z: 1 },
        { x: -6, z: 1 },
      ],
      /its own station|too tight|itself/,
    ],
    [
      'a way across itself',
      [
        { x: 12, z: -8 },
        { x: -4, z: -14 },
        { x: 12, z: -20 },
        { x: -6, z: -6 },
      ],
      /into itself|too tight/,
    ],
  ])('says no to %s', (_, course, reason) => {
    expect(problem(course)).toMatch(reason);
  });

  it('allows the usual one', () => {
    expect(problem(railway.motion.course)).toBeUndefined();
  });
});
