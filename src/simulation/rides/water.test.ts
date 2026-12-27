import { describe, expect, it } from 'vitest';
import { RIDES, rideDefinition } from '../content/catalogue.ts';
import type { DefinitionFor } from '../content/schema.ts';
import { distance } from '../vector.ts';
import { carTimes } from './engine.ts';
import { motionOf } from './engines.ts';
import { boatAt, channelOf, drifted, swellAt } from './water.ts';

type Water = DefinitionFor<'water'>;
const rides = RIDES.filter((ride): ride is Water => ride.engine === 'water');
const named = (id: string): Water => {
  const ride = rideDefinition(id);
  if (ride.engine !== 'water') throw new Error(`${id} is not a water ride`);
  return ride;
};
/** The same Ride with something wrong with it. */
const spoilt = (id: string, change: Partial<Water['motion']>): string[] => {
  const ride = named(id);
  return motionOf({ ...ride, motion: { ...ride.motion, ...change } }).problems();
};
const LAP_STEP = 0.1;

describe('water rides', () => {
  it('are the nine in the plan', () => {
    expect(rides.map(({ id }) => id).sort()).toEqual([
      'canoe-trail',
      'jungle-cruise-raft',
      'log-flume',
      'river-rapids',
      'splash-battle',
      'swan-boats',
      'tube-slide',
      'water-chute',
      'wave-tank',
    ]);
  });
});

describe.each(rides)('$name', (ride) => {
  const { motion } = ride;
  const { lap, circuit, floats, table } = channelOf(motion);

  it('keeps every boat a safe distance from the others all the way round', () => {
    const { length, width } = motion.boat;
    // Two boats that follow one line can only touch if their middles come this near.
    const least = motion.boat.round ? width : length;
    for (let time = 0; time < lap; time += LAP_STEP) {
      const boats = carTimes(time, { ...motion, cars: motion.boats }).map(({ seconds, run }) =>
        boatAt(motion, seconds, run),
      );
      boats.forEach(({ at }, index) => {
        for (const other of boats.slice(index + 1)) {
          expect(distance(at, other.at)).toBeGreaterThan(least + 0.2);
        }
      });
    }
  });

  it('comes back to the station for every trip, with no jump on the way', () => {
    for (let run = 0; run < motion.boats; run++) {
      const [start, end] = [boatAt(motion, 0, run), boatAt(motion, table.duration, run)];
      expect(distance(start.at, end.at)).toBeLessThan(0.15);
      let before = start;
      for (let time = LAP_STEP; time <= table.duration; time += LAP_STEP) {
        const now = boatAt(motion, time, run);
        expect(distance(before.at, now.at)).toBeLessThan(1.3);
        // It never spins quicker than a third of a turn in a second.
        expect(distance(before.z, now.z)).toBeLessThan(0.21);
        before = now;
      }
    }
  });

  it('bobs where it floats, and not where it is carried', () => {
    const rise = (time: number) => {
      const place = table.at(time);
      return boatAt(motion, time, 1).at.y - circuit.at(place).position.y;
    };
    let most = 0;
    for (let time = 0; time < table.duration; time += LAP_STEP) {
      const free = floats(table.at(time));
      if (free === 0) expect(Math.abs(rise(time))).toBeLessThan(0.3);
      else most = Math.max(most, Math.abs(rise(time)));
    }
    expect(most).toBeGreaterThan(motion.boat.bob * 0.5);
  });

  it('looks the same after every lap', () => {
    const { parts } = motionOf(ride);
    for (const time of [0, 7.3, lap * 0.6]) {
      const [now, later] = [parts(time), parts(time + lap)];
      now.forEach(({ position, part }, index) => {
        expect(later[index]?.part).toBe(part);
        expect(distance(position, later[index]?.position ?? position)).toBeLessThan(1e-4);
      });
    }
  });
});

describe('boats that turn freely', () => {
  const { motion } = named('river-rapids');
  const { table, freed } = channelOf(motion);

  it('begin and end straight and in the middle, whatever happens on the way', () => {
    for (let trip = 0; trip < 20; trip++) {
      const [start, end] = [drifted(motion, trip, 0), drifted(motion, trip, 1)];
      expect(start.aside).toBeCloseTo(0, 9);
      expect(end.aside).toBeCloseTo(0, 9);
      expect(Math.cos(start.angle)).toBeCloseTo(1, 9);
      expect(Math.cos(end.angle)).toBeCloseTo(1, 9);
    }
  });

  it('drift differently from one trip to the next, but the same every time they are asked', () => {
    const half = Array.from({ length: motion.boats }, (_, run) => boatAt(motion, 25, run));
    const again = Array.from({ length: motion.boats }, (_, run) => boatAt(motion, 25, run));
    expect(again).toEqual(half);
    half.forEach(({ z }, run) => {
      for (const other of half.slice(run + 1)) expect(distance(z, other.z)).toBeGreaterThan(0.05);
    });
  });

  it('turn a long way round, and stay inside the banks', () => {
    const { circuit } = channelOf(motion);
    let [most, furthest] = [0, 0];
    for (let run = 0; run < motion.boats; run++) {
      for (let time = 0; time < table.duration; time += 0.25) {
        const place = table.at(time);
        const { angle, aside } = drifted(motion, run, freed(place));
        most = Math.max(most, Math.abs(angle));
        expect(Math.abs(aside)).toBeLessThanOrEqual(1);
        const { at } = boatAt(motion, time, run);
        const middle = circuit.at(place).position;
        furthest = Math.max(furthest, Math.hypot(at.x - middle.x, at.z - middle.z));
      }
    }
    expect(most).toBeGreaterThan(Math.PI * 2);
    expect(furthest + motion.boat.width / 2).toBeLessThan(motion.halfWidth);
  });
});

describe('a splash', () => {
  const ride = named('log-flume');
  const { motion } = ride;
  const { circuit, table } = channelOf(motion);
  const [splash] = motion.splashes;
  const place = circuit.bends[splash?.at ?? 0]?.distance ?? 0;
  const water = circuit.at(place).position.y;
  const highest = (time: number, part: string) =>
    Math.max(
      ...motionOf(ride)
        .parts(time)
        .filter((pose) => pose.part.startsWith(part))
        .map(({ position }) => position.y - water),
    );

  it('goes up as a boat lands, and falls back under the water before the next one', () => {
    const lands = table.when(place);
    expect(highest(lands + 0.5, 'spray')).toBeGreaterThan(0.8);
    expect(highest(lands + 0.35, 'wave')).toBeGreaterThan(-0.2);
    expect(highest(lands + 3.4, 'spray')).toBeLessThan(0);
    expect(highest(lands + 3.4, 'wave')).toBeLessThan(-1);
  });

  it('comes at the bottom of a long, quick drop', () => {
    const top = circuit.at((circuit.bends[(splash?.at ?? 1) - 1]?.distance ?? 0) - 1).position.y;
    expect(top - water).toBeGreaterThan(6);
    expect(table.speed(table.when(place - 2))).toBeGreaterThan(6);
  });
});

describe('mistakes in the definition of a water ride', () => {
  const { motion } = named('log-flume');

  it('are all found', () => {
    expect(spoilt('log-flume', {})).toEqual([]);
    expect(spoilt('log-flume', { halfWidth: 0.6 }).join()).toMatch(/touch the side/);
    expect(spoilt('log-flume', { boats: 9, interval: 50 / 9 }).join()).toMatch(/come within/);
    const far = motion.course.map((corner, index) =>
      index === 2 ? { ...corner, z: -12 } : corner,
    );
    expect(spoilt('log-flume', { course: far }).join()).toMatch(/its own space/);
    const low = motion.course.map((corner) => ({ ...corner, y: corner.y - 0.6 }));
    expect(spoilt('log-flume', { course: low }).join()).toMatch(/under the ground/);
    expect(spoilt('log-flume', { splashes: [{ at: 3, strength: 3, drops: 4 }] }).join()).toMatch(
      /open water|station/,
    );
    const odd = [{ part: 'wheel', moves: [{ kind: 'turn', axis: 'x', amount: 1, period: 7 }] }];
    expect(spoilt('log-flume', { scenes: odd as Water['motion']['scenes'] }).join()).toMatch(
      /not back in its place/,
    );
  });
});

describe('a ring of waves', () => {
  const tank = named('wave-tank');
  const { motion } = tank;
  const { swell } = motion;
  if (!swell) throw new Error('There are no waves');
  const middle = (swell.inner + swell.outer) / 2;

  it('is calm on both sides, and goes up and down in between', () => {
    expect(swellAt(motion, swell.x + swell.outer + 0.1, swell.z, 1)).toBe(0);
    expect(swellAt(motion, swell.x + swell.inner - 0.1, swell.z, 1)).toBe(0);
    const heights = Array.from({ length: 60 }, (_, index) =>
      swellAt(motion, swell.x + middle, swell.z, index / 10),
    );
    expect(Math.max(...heights)).toBeCloseTo(swell.height, 1);
    expect(Math.min(...heights)).toBeCloseTo(-swell.height, 1);
  });

  it('lifts boats and leans them, but leaves them level at the station', () => {
    const { lap, circuit } = channelOf(motion);
    expect(boatAt(motion, 0, 0).at.y).toBeCloseTo(circuit.at(0).position.y, 1);
    const trip = Array.from({ length: Math.floor(lap * 5) }, (_, index) =>
      boatAt(motion, index / 5, 0),
    );
    const heights = trip.map(({ at }) => at.y);
    expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(swell.height);
    expect(Math.max(...trip.map(({ z }) => Math.abs(z.y)))).toBeGreaterThan(0.12);
  });

  it('turns the way that its crests go, and carries every boat over the same waves', () => {
    const ring = (time: number) =>
      motionOf(tank)
        .parts(time)
        .find(({ part }) => part === 'swell');
    const turned = (ring(1)?.yaw ?? 0) - (ring(0)?.yaw ?? 0);
    // A crest that turns with the ring stays a crest.
    const crest = (time: number, angle: number) =>
      swellAt(motion, swell.x + Math.cos(angle) * middle, swell.z - Math.sin(angle) * middle, time);
    expect(crest(1, 0.3 + turned)).toBeCloseTo(crest(0, 0.3), 6);
    expect(crest(motion.interval + 0.4, 1)).toBeCloseTo(crest(0.4, 1), 6);
  });

  it('is refused if it does not fit the Ride', () => {
    const calm = (change: Partial<typeof swell>) =>
      spoilt('wave-tank', { swell: { ...swell, ...change } });
    expect(calm({ period: 2.7 }).join()).toMatch(/whole number of waves/);
    expect(calm({ outer: 16 }).join()).toMatch(/calm water/);
    expect(calm({ inner: 12 }).join()).toMatch(/no width/);
  });
});
