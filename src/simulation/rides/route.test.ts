import { describe, expect, it } from 'vitest';
import { RIDES, rideDefinition } from '../content/catalogue.ts';
import type { DefinitionFor } from '../content/schema.ts';
import { findObject } from '../state.ts';
import { at, build, connect, lineOf, newPark, run, runUntil, send } from '../testing/parks.ts';
import { distance } from '../vector.ts';
import type { Vector } from '../vector.ts';
import { motionOf } from './engines.ts';
import { riderPose } from './seats.ts';

type Definition = DefinitionFor<'route'>;
const racer = rideDefinition('mat-racer') as Definition;
const bridges = rideDefinition('rope-bridges') as Definition;
const lanes = racer.motion.lanes?.length ?? 0;

/** The race is the only curve on the Mat Racer. */
const START = racer.motion.sections.findIndex(({ kind }) => kind === 'curve');
const FINISH = 7;

/** When somebody goes past the finish, counted from when the first rider of the group set off. */
function finishTime(run: number): number {
  const motion = motionOf(racer);
  for (let time = 20; time < motion.runTime(run); time += 0.005) {
    if (motion.seatPose(0, time, { run }).position.z >= FINISH) {
      return time + (run % lanes) * motion.interval;
    }
  }
  throw new Error('It never finished');
}

const orders = Array.from({ length: 24 }, (_, group) =>
  Array.from({ length: lanes }, (_, lane) => finishTime(group * lanes + lane)),
);

describe('every Ride with a route', () => {
  const all = RIDES.filter((ride): ride is Definition => ride.engine === 'route');

  it.each(all.map((ride) => [ride.name, ride] as const))(
    '%s keeps every rider apart, with one on every beat',
    (_, ride) => {
      const motion = motionOf(ride);
      const { interval } = motion;
      const longest = Math.ceil(motion.duration / interval);
      for (let clock = 40 * interval; clock < (40 + 2 * lanes) * interval; clock += 0.1) {
        const newest = Math.floor(clock / interval);
        const people: Vector[] = [];
        for (let run = newest - longest; run <= newest; run++) {
          const seconds = clock - run * interval;
          if (seconds >= motion.runTime(run)) continue;
          people.push(motion.seatPose(0, seconds, { run }).position);
        }
        expect(people.length).toBeGreaterThan(5);
        people.forEach((a, index) => {
          for (const b of people.slice(index + 1)) {
            const flat = Math.hypot(a.x - b.x, a.z - b.z);
            const isApart = flat > 0.6 || Math.abs(a.y - b.y) > 1.9;
            if (!isApart) throw new Error(`At ${clock}: ${JSON.stringify([a, b])}`);
          }
        });
      }
    },
  );

  it.each(all.map((ride) => [ride.name, ride] as const))(
    '%s moves every rider smoothly, inside its own space',
    (_, ride) => {
      const motion = motionOf(ride);
      for (const run of [0, 1, 7, 100, 1003]) {
        let before = motion.seatPose(0, 0, { run }).position;
        for (let time = 0; time < motion.runTime(run); time += 1 / 60) {
          const { position } = motion.seatPose(0, time, { run });
          expect(distance(position, before)).toBeLessThan(0.2);
          expect(Math.abs(position.x)).toBeLessThan((ride.size.width * 3) / 2 - 0.3);
          before = position;
        }
        expect(motion.runTime(run)).toBeLessThanOrEqual(motion.duration + 1e-9);
      }
    },
  );
});

describe('races', () => {
  it('start all together, side by side', () => {
    const motion = motionOf(racer);
    const racers = (clock: number) =>
      Array.from({ length: lanes }, (_, lane) =>
        motion.seatPose(0, clock - lane * motion.interval, { run: 60 + lane }),
      );
    let start = 20;
    while (racers(start).some(({ position }) => position.z < -10.69)) start += 0.01;
    const line = racers(start - 0.1);
    expect(line.map(({ stance }) => stance)).toEqual(Array(lanes).fill('slide'));
    for (const { position } of line) expect(position.z).toBeCloseTo(-10.7, 1);
    expect(new Set(line.map(({ position }) => position.x)).size).toBe(lanes);
  });

  it('are close, and have a different winner from run to run', () => {
    const winners = orders.map((times) => times.indexOf(Math.min(...times)));
    expect(new Set(winners).size).toBeGreaterThanOrEqual(4);
    for (const times of orders) {
      const gap = Math.max(...times) - Math.min(...times);
      expect(gap).toBeGreaterThan(0.1);
      expect(gap).toBeLessThan(1.6);
    }
  });

  it('see riders overtake on the way down', () => {
    const motion = motionOf(racer);
    let changes = 0;
    for (let group = 0; group < 10; group++) {
      let leader = -1;
      for (let clock = 33; clock < 45; clock += 0.05) {
        const places = Array.from(
          { length: lanes },
          (_, lane) =>
            motion.seatPose(0, clock - lane * motion.interval, { run: group * lanes + lane })
              .position.z,
        );
        const furthest = Math.max(...places);
        if (furthest < -8 || furthest > FINISH) continue;
        const now = places.indexOf(furthest);
        if (leader >= 0 && now !== leader) changes++;
        leader = now;
      }
    }
    expect(START).toBeGreaterThan(0);
    expect(changes).toBeGreaterThan(3);
  });

  it('are the same for the Worker and the page', () => {
    expect(finishTime(3)).toBe(orders[0]?.[3]);
  });

  it('put a mat under everybody who is sliding, and nobody else', () => {
    const motion = motionOf(racer);
    const trips = Array.from({ length: 30 }, (_, run) => ({ run, seconds: 45 - run * 1.5 }));
    const sliding = trips.filter(
      ({ run, seconds }) => motion.seatPose(0, seconds, { run }).stance === 'slide',
    );
    const mats = motion.parts(0, { trips });
    expect(sliding.length).toBeGreaterThan(0);
    expect(mats).toHaveLength(sliding.length);
    sliding.forEach(({ run, seconds }, index) => {
      expect(mats[index]?.position).toEqual(motion.seatPose(0, seconds, { run }).position);
    });
  });
});

describe('riders who set off on the beat', () => {
  it.each([racer, bridges])('use several lanes of $name in a park', ({ id: name, motion }) => {
    const state = newPark();
    const tiles = lineOf([32, 63], [32, 57], [12, 57]);
    send(state, { type: 'layPath', kind: 'path', level: 0, tiles });
    const id = build(state, { kind: 'ride', definition: name }, at(20, 44));
    connect(state, id, 4);
    send(state, { type: 'setOpen', id, open: true });
    send(state, { type: 'setParkOpen', open: true });
    const runtime = () => {
      const now = state.attractions[id];
      if (!now) throw new Error('It has gone');
      return now;
    };
    expect(runUntil(state, () => runtime().riders.length >= 5, 600)).toBe(true);
    const object = findObject(state, id);
    if (object?.kind !== 'ride') throw new Error('It has gone');
    const used = new Set<number>();
    for (let turn = 0; turn < 300; turn++) {
      run(state, 0.2);
      const people = runtime().riders.map((rider) => {
        expect(rider.since % (motion.interval * 60)).toBe(0);
        used.add((rider.since / (motion.interval * 60)) % (motion.lanes?.length ?? 1));
        return riderPose(object, runtime(), rider, state.step)?.position as Vector;
      });
      people.forEach((a, index) => {
        for (const b of people.slice(index + 1)) expect(distance(a, b)).toBeGreaterThan(0.6);
      });
    }
    expect(used.size).toBe(motion.lanes?.length);
  });
});

describe('hops', () => {
  const hopped = structuredClone(racer);
  const first = hopped.motion.sections[0];
  if (first?.kind !== 'line') throw new Error('The Mat Racer begins with a line');
  first.hops = { count: 2, height: 0.5 };
  const [plain, bouncy] = [motionOf(racer), motionOf(hopped)];
  const seconds = Math.hypot(1.6, 0.1) / first.speed;
  const lift = (share: number) =>
    bouncy.seatPose(0, seconds * share, { run: 0 }).position.y -
    plain.seatPose(0, seconds * share, { run: 0 }).position.y;

  it('rise in the middle and land at the end of each one', () => {
    expect(lift(0.25)).toBeCloseTo(0.5);
    expect(lift(0.75)).toBeCloseTo(0.5);
    for (const share of [0, 0.5, 1]) expect(lift(share)).toBeCloseTo(0);
  });

  it('take no longer than walking, and stop with their section', () => {
    expect(bouncy.runTime(0)).toBe(plain.runTime(0));
    expect(lift(1.3)).toBe(0);
  });
});

describe('scenery that moves', () => {
  const withActors = (actors: Definition['motion']['actors']) =>
    motionOf({ ...racer, motion: { ...racer.motion, actors } });
  const moves = [{ kind: 'slide' as const, axis: 'y' as const, amount: 1, period: 4 }];

  it('goes on for as long as the Ride runs, whoever is riding', () => {
    const motion = withActors([{ part: 'duck', moves }]);
    const height = (seconds: number) =>
      motion.parts(seconds, { trips: [] }).find(({ part }) => part === 'duck')?.position.y;
    expect(height(1)).toBeCloseTo(1);
    expect(height(3)).toBeCloseTo(-1);
    expect(height(401)).toBeCloseTo(1);
    expect(motion.problems()).toEqual([]);
  });

  it('is refused if it would stop or jump', () => {
    const keys = [{ at: 0 }, { at: 2, y: 1 }];
    expect(
      withActors([{ part: 'duck', keys }])
        .problems()
        .join(),
    ).toMatch(/must loop/);
    expect(
      withActors([{ part: 'duck', keys, loops: true }])
        .problems()
        .join(),
    ).toMatch(/does not end where it began/);
  });
});

describe('a route that does not add up', () => {
  it('is refused', () => {
    const motion = structuredClone(racer.motion);
    delete motion.lanes;
    expect(
      motionOf({ ...racer, motion })
        .problems()
        .join(),
    ).toMatch(/only on a Ride with lanes/);
    const uneven = { ...racer, motion: { ...racer.motion, interval: 1.51 } };
    expect(motionOf(uneven).problems().join()).toMatch(/whole number of steps/);
  });
});
