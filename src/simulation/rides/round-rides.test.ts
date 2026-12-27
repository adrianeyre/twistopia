import { describe, expect, it } from 'vitest';
import { RIDES, rideDefinition } from '../content/catalogue.ts';
import type { DefinitionFor, EngineName, RideDefinition } from '../content/schema.ts';
import { cross, dot, length, subtract } from '../vector.ts';
import { carTimes } from './engine.ts';
import { motionOf } from './engines.ts';
import { spinAngle, swingAngle } from './pendulum.ts';

/** Checks for what the later Rides added to the carousel, pendulum and big wheel engines. */

const only = <E extends EngineName>(id: string, engine: E): DefinitionFor<E> => {
  const definition = rideDefinition(id);
  if (definition.engine !== engine) throw new Error(`${id} has another engine`);
  return structuredClone(definition) as DefinitionFor<E>;
};
type Row = DefinitionFor<'carousel'>['motion']['rows'][number];
const using = <E extends EngineName>(engine: E) =>
  RIDES.filter((ride): ride is RideDefinition & DefinitionFor<E> => ride.engine === engine);
const times = (duration: number, step: number) =>
  Array.from({ length: Math.floor(duration / step) + 1 }, (_, index) => index * step);

describe('carousels with other mounts', () => {
  it.each(using('carousel').map((ride) => [ride.name, ride] as const))(
    '%s lifts and lowers its riders smoothly as it turns',
    (_, ride) => {
      const motion = motionOf(ride);
      let speed = 0;
      let before = motion.seatPose(0, 0).position.y;
      for (const time of times(ride.duration, 1 / 60).slice(1)) {
        const { y } = motion.seatPose(0, time).position;
        const next = (y - before) * 60;
        expect(Math.abs(next - speed)).toBeLessThan(0.05);
        [before, speed] = [y, next];
      }
      expect(motion.seatPose(0, ride.duration).position.y).toBeCloseTo(
        motion.seatPose(0, 0).position.y,
        6,
      );
    },
  );

  it('send a swell round the row, with each mount a little behind the one before', () => {
    const sea = only('sea-horses', 'carousel');
    const motion = motionOf(sea);
    const { seats, swell = 0, rise } = sea.motion.rows[0] as Row;
    const heights = Array.from(
      { length: seats },
      (_, seat) => motion.seatPose(seat, 20).position.y,
    );
    const at = (seat: number) => heights[(seat + seats) % seats] as number;
    const crests = heights.filter((y, seat) => y >= at(seat + 1) - 1e-9 && y > at(seat - 1));
    expect(crests).toHaveLength(swell);
    expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(rise);
  });

  it('lift the nose on the way up, about a pole that stays upright', () => {
    const motion = motionOf(only('sea-horses', 'carousel'));
    for (const time of times(20, 0.35)) {
      const [now, next] = [motion.seatPose(2, 25 + time), motion.seatPose(2, 25.02 + time)];
      const climb = (next.position.y - now.position.y) / 0.02;
      if (Math.abs(climb) > 0.1) expect(Math.sign(now.forward.y)).toBe(Math.sign(climb));
      const poles = motion.parts(25 + time).filter(({ part }) => part === 'pole');
      expect(poles).toHaveLength(20);
      for (const { pitch = 0, roll } of poles) {
        expect(pitch).toBeCloseTo(0, 6);
        expect(roll).toBeCloseTo(0, 6);
      }
    }
  });

  it('seat people side by side on benches, facing the way they travel', () => {
    const motion = motionOf(only('jungle-parade', 'carousel'));
    const [a, b] = [motion.seatPose(12, 30), motion.seatPose(13, 30)];
    expect([a.stance, motion.seatPose(0, 30).stance]).toEqual(['sit', 'astride']);
    expect(length(subtract(a.position, b.position))).toBeCloseTo(0.55, 6);
    expect(dot(a.forward, b.forward)).toBeCloseTo(1, 6);
    expect(dot(subtract(a.position, b.position), a.forward)).toBeCloseTo(0, 6);
    expect(motion.seats).toBe(24);
    const shapes = motion.parts(0).map(({ part }) => part);
    expect(new Set(shapes)).toEqual(
      new Set(['deck', 'mount-0', 'mount-1', 'mount-2', 'mount-3', 'mount-4', 'mount-5']),
    );
  });

  it('are rejected if mounts would touch each other or the deck', () => {
    const jungle = (edit: (row: Row) => void) => {
      const ride = only('jungle-parade', 'carousel');
      edit(ride.motion.rows[0] as Row);
      return motionOf(ride).problems().join();
    };
    expect(jungle((row) => void (row.seats = 16))).toMatch(/two mounts in a row would touch/);
    expect(jungle((row) => void (row.radius = 5))).toMatch(/two rows of mounts would touch/);
    expect(jungle((row) => void (row.rise = 0.4))).toMatch(/pass through the deck/);
  });
});

describe('big wheels', () => {
  it.each(using('big-wheel').map((ride) => [ride.name, ride] as const))(
    '%s keeps its cabins level, and picks each one up at the bottom',
    (_, ride) => {
      const motion = motionOf(ride);
      expect(motion.problems()).toEqual([]);
      const { boarding, axleHeight, radius, loading } = ride.motion;
      for (const time of times(motion.interval * motion.cars, 0.5)) {
        for (const { part, pitch = 0, roll } of motion.parts(time)) {
          if (part.startsWith('cabin')) expect(Math.abs(pitch) + Math.abs(roll)).toBe(0);
        }
        for (const { seconds } of carTimes(time, motion)) {
          expect(motion.seatPose(0, seconds).up.y).toBe(1);
        }
      }
      // All the while that a cabin waits, it is close to the lowest point.
      const lowest = axleHeight - radius + (ride.motion.seats[0]?.y ?? 0);
      const boardingAt = (t: number) => motion.seatPose(0, t - boarding).position;
      const heights = times(boarding, 0.25).map(boardingAt);
      for (const { y } of heights) expect(y - lowest).toBeLessThan(0.15);
      const moved = length(subtract(boardingAt(boarding), boardingAt(0)));
      if (loading === 'stopped') expect(moved).toBeLessThan(1e-9);
      // Slower than a slow walk, so that people can step in.
      else expect(moved / boarding).toBeLessThan(0.7);
    },
  );

  it('load in both of the ways that real wheels do', () => {
    const ways = using('big-wheel').map(({ motion }) => motion.loading);
    expect(new Set(ways)).toEqual(new Set(['stopped', 'moving']));
  });

  it('are rejected if a cabin would touch the rims, the ground or its neighbour', () => {
    const change = (edit: (motion: DefinitionFor<'big-wheel'>['motion']) => void) => {
      const ride = only('balloon-wheel', 'big-wheel');
      edit(ride.motion);
      return motionOf(ride).problems().join();
    };
    expect(change((motion) => void (motion.gap = 2))).toMatch(/touch the wheel/);
    expect(change((motion) => void (motion.axleHeight = 9))).toMatch(/touch the ground/);
    expect(change((motion) => void (motion.radius = 5.5))).toMatch(/two cabins would touch/);
  });
});

describe('carousels with wheels', () => {
  const cycle = () => {
    const ride = only('gallopers', 'carousel');
    const row = ride.motion.rows[0] as Row;
    ride.motion.rows = [
      { ...row, rise: 0, rolls: [{ radius: 0.6, ahead: 0.2, below: 0.6, shapes: [0, 1] }] },
    ];
    return ride;
  };

  it('roll them along the deck, and stop them as they started', () => {
    const ride = cycle();
    const motion = motionOf(ride);
    expect(motion.problems()).toEqual(['capacity is 24, but there is room for 12']);
    const rolls = (time: number) =>
      motion.parts(time).filter(({ part }) => part.startsWith('roll'));
    expect(
      rolls(0)
        .map(({ part }) => part)
        .slice(0, 3),
    ).toEqual(['roll-0', 'roll-1', 'roll-0']);
    // It touches the deck.
    expect(rolls(20)[0]?.position.y).toBeCloseTo(ride.motion.deckHeight + 0.6, 6);
    // The top of a wheel goes forwards. At first it is level, so its pitch shows the turn.
    expect(rolls(1)[0]?.pitch).toBeLessThan(0);
    const [start, end] = [rolls(0)[0], rolls(ride.duration)[0]];
    expect(Math.sin(end?.pitch ?? 1)).toBeCloseTo(Math.sin(start?.pitch ?? 0), 6);
    expect(Math.cos(end?.roll ?? 1)).toBeCloseTo(1, 6);
  });

  it('are rejected if a wheel would go through the deck', () => {
    const ride = cycle();
    (ride.motion.rows[0] as Row).rise = 0.2;
    expect(motionOf(ride).problems().join()).toMatch(/wheel would pass through the deck/);
  });
});

describe('big wheels with something extra', () => {
  const change = (edit: (ride: DefinitionFor<'big-wheel'>) => void) => {
    const ride = only('balloon-wheel', 'big-wheel');
    edit(ride);
    return ride;
  };

  it('share the cabins between a pair of wheels that turn opposite ways', () => {
    const ride = change(({ motion }) => {
      motion.cabins = 16;
      motion.pair = { apart: 18 };
    });
    const motion = motionOf(ride);
    expect(motion.problems()).toEqual([]);
    const { interval, boarding } = motion;
    const at = (run: number, seconds: number) => motion.seatPose(0, seconds, { run }).position;
    for (const time of times(interval * 16 - boarding, 1.3)) {
      const [left, right] = [at(0, time), at(1, time)];
      expect(left.y).toBeCloseTo(right.y, 6);
      // The seat is a little to the left of the middle of both cabins.
      expect(left.x + 0.66).toBeCloseTo(-(right.x + 0.66), 6);
    }
    // Each waits at the bottom while its own cabin loads, and both come back there.
    expect(at(1, -boarding).x).toBeCloseTo(9 - 0.66, 6);
    expect(at(1, 0).x).toBeCloseTo(9 - 0.66, 6);
    // A run may be below zero, and still belongs to one of the two.
    expect(at(-1, 7)).toEqual(at(1, 7));
    const wheels = (time: number) => motion.parts(time).filter(({ part }) => part === 'wheel');
    expect(wheels(0).map(({ position }) => position.x)).toEqual([-9, 9]);
    expect((wheels(3)[0]?.roll ?? 0) - (wheels(0)[0]?.roll ?? 0)).toBeGreaterThan(0.01);
    expect(wheels(interval + 3)[1]?.roll).toBeCloseTo(-(wheels(3)[0]?.roll ?? 0), 6);
    // Every cabin hangs from a rim.
    for (const { part, position } of motion.parts(37)) {
      if (!part.startsWith('cabin')) continue;
      const out = Math.hypot(Math.abs(position.x) - 9, position.y - ride.motion.axleHeight);
      expect(out).toBeCloseTo(ride.motion.radius, 6);
    }
    expect(
      motionOf(change((r) => void (r.motion.pair = { apart: 14 })))
        .problems()
        .join(),
    ).toMatch(/cabins of one wheel would touch the other/);
    const odd = change(({ motion: own }) => {
      own.pair = { apart: 18 };
      own.cabins = 9;
    });
    expect(motionOf(odd).problems().join()).toMatch(/odd number of cabins/);
  });

  it('turn each cabin on its hook, and face it the same way at every stop', () => {
    const motion = motionOf(change((ride) => void (ride.motion.spins = 1)));
    const { duration, interval } = motion;
    const [start, half, end] = [0, interval * 4, duration].map(
      (time) => motion.seatPose(0, time).forward,
    );
    expect(start?.x).toBeCloseTo(1, 6);
    expect(half?.x).toBeCloseTo(-1, 6);
    expect(end?.x).toBeCloseTo(1, 6);
    expect(motion.seatPose(0, 11).up.y).toBe(1);
  });

  it('drive cogs that turn a whole number of times', () => {
    const gears = [{ x: 1, y: 2, z: 3, turns: -4 }];
    const motion = motionOf(change((ride) => void (ride.motion.gears = gears)));
    const at = (time: number, name: string) =>
      motion.parts(time).find(({ part }) => part === name)?.roll ?? 0;
    expect(at(1, 'gear-0')).toBeCloseTo(at(1, 'wheel') * -4, 6);
    expect(motion.parts(1).find(({ part }) => part === 'gear-0')?.position).toEqual({
      x: 1,
      y: 2,
      z: 3,
    });
    const lap = motion.interval * motion.cars;
    expect(Math.cos(at(lap, 'gear-0'))).toBeCloseTo(1, 6);
  });
});

describe('pendulums of other shapes', () => {
  it('leave Pirate Galleon exactly as it was', () => {
    const galleon = only('pirate-galleon', 'pendulum');
    const { rows = [], axleHeight } = galleon.motion;
    const motion = motionOf(galleon);
    expect(motion.parts(0).map(({ part }) => part)).toEqual(['swing']);
    expect(motion.ends).toEqual({ front: 28, back: 0 });
    for (const time of times(galleon.duration, 0.7)) {
      const angle = swingAngle(galleon, time);
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      expect(motion.parts(time)[0]?.roll).toBeCloseTo(angle, 9);
      rows.forEach(({ x, y, width }, row) => {
        const pose = motion.seatPose(row * 4 + 1, time);
        expect(pose.stance).toBe('sit');
        const facing = x > 0 ? -1 : 1;
        for (const [found, wanted] of [
          [
            pose.position,
            { x: x * cos - y * sin, y: axleHeight + x * sin + y * cos, z: -width / 8 },
          ],
          [pose.forward, { x: facing * cos, y: facing * sin, z: 0 }],
          [pose.up, { x: -sin, y: cos, z: 0 }],
        ] as const) {
          expect(length(subtract(found, wanted))).toBeLessThan(1e-9);
        }
      });
    }
  });

  it('turn parts of the frame on the spot, and leave them as they started', () => {
    const turners = using('pendulum').filter(({ motion }) => motion.turning);
    expect(turners.length).toBeGreaterThan(1);
    for (const ride of turners) {
      const { turning = [], ...rest } = ride.motion;
      const [motion, plain] = [motionOf(ride), motionOf({ ...ride, motion: rest })];
      for (const time of times(ride.duration, 1.3)) {
        const parts = motion.parts(time);
        // Everything that swings does the same with and without them.
        expect(parts.slice(0, -turning.length)).toEqual(plain.parts(time));
        parts.slice(-turning.length).forEach(({ part, position }, index) => {
          expect(part).toBe(turning[index]?.part);
          const { x, y, z } = position;
          expect([x, y, z]).toEqual(turning[index]?.place);
        });
      }
      turning.forEach(({ part, axis }) => {
        const angle = (time: number) => {
          const pose = motion.parts(time).find((found) => found.part === part);
          if (!pose) throw new Error(`${part} is missing`);
          const { pitch = 0, yaw = 0, roll = 0 } = pose;
          return { x: pitch, y: yaw, z: roll }[axis];
        };
        const seen = times(ride.duration, 0.2).map(angle);
        expect(Math.max(...seen) - Math.min(...seen)).toBeGreaterThan(3);
        expect(Math.cos(angle(ride.duration))).toBeCloseTo(Math.cos(angle(0)), 6);
        expect(Math.sin(angle(ride.duration))).toBeCloseTo(Math.sin(angle(0)), 6);
      });
    }
  });

  it('spin the riders of Frisbee Frenzy while its arm swings', () => {
    const frisbee = only('frisbee-frenzy', 'pendulum');
    const motion = motionOf(frisbee);
    expect(motion.problems()).toEqual([]);
    const middle = times(4, 0.1).map((time) => 36 + time);
    const spun = spinAngle(frisbee, 40) - spinAngle(frisbee, 36);
    expect(Math.abs(spun)).toBeGreaterThan(3);
    const arms = middle.map((time) => swingAngle(frisbee, time));
    expect(Math.max(...arms) - Math.min(...arms)).toBeGreaterThan(1.5);
    // Everyone faces away from the middle, and sits square to the disc.
    for (const time of middle) {
      const [one, opposite] = [motion.seatPose(0, time), motion.seatPose(12, time)];
      expect(dot(one.forward, opposite.forward)).toBeCloseTo(-1, 6);
      expect(dot(subtract(one.position, opposite.position), one.forward)).toBeCloseTo(5.8, 6);
      expect(length(cross(one.up, opposite.up))).toBeLessThan(1e-6);
    }
    // Everyone gets off where they got on.
    const [first, last] = [motion.seatPose(5, 0), motion.seatPose(5, frisbee.duration)];
    expect(length(subtract(first.position, last.position))).toBeLessThan(1e-6);
    expect(length(subtract(first.forward, last.forward))).toBeLessThan(1e-6);
  });

  it('lower the boarding floor out of the way before the disc swings far', () => {
    const frisbee = only('frisbee-frenzy', 'pendulum');
    const floor = (time: number) =>
      motionOf(frisbee)
        .parts(time)
        .find(({ part }) => part === 'floor')?.position.y ?? 0;
    expect(floor(0)).toBeCloseTo(1.34, 6);
    expect(floor(frisbee.duration / 2)).toBeCloseTo(0.58, 6);
    expect(floor(frisbee.duration)).toBeCloseTo(1.34, 6);
    const slow = structuredClone(frisbee);
    if (slow.motion.disc?.floor) slow.motion.disc.floor.seconds = 20;
    expect(motionOf(slow).problems().join()).toMatch(/touch the floor/);
  });

  it('hold Banana Boat part-level, with everyone facing across the swing', () => {
    const banana = only('banana-boat', 'pendulum');
    const motion = motionOf(banana);
    expect(motion.problems()).toEqual([]);
    let furthest = 0;
    for (const time of times(banana.duration, 0.1)) {
      const { up, forward, position } = motion.seatPose(4, time);
      const arm = Math.abs(swingAngle(banana, time));
      const tip = Math.acos(Math.min(1, up.y));
      expect(tip).toBeCloseTo(arm * 0.25, 4);
      expect(forward.z).toBeCloseTo(1, 6);
      furthest = Math.max(furthest, Math.abs(position.x));
    }
    expect(furthest).toBeGreaterThan(4);
  });

  it('are rejected if they could touch the ground, the axle or the frame', () => {
    const change = (id: string, edit: (motion: DefinitionFor<'pendulum'>['motion']) => void) => {
      const ride = only(id, 'pendulum');
      edit(ride.motion);
      return motionOf(ride).problems().join();
    };
    expect(change('banana-boat', (motion) => void (motion.axleHeight = 6.5))).toMatch(/ground/);
    expect(change('banana-boat', ({ cradle }) => void (cradle && (cradle.arm = 1.2)))).toMatch(
      /axle/,
    );
    expect(change('banana-boat', (motion) => void (motion.maxAngle = 80))).toMatch(/outside the R/);
    expect(change('frisbee-frenzy', (motion) => void (motion.axleHeight = 10))).toMatch(/ground/);
    expect(change('frisbee-frenzy', ({ disc }) => void (disc && (disc.radius = 3.4)))).toMatch(
      /hull/,
    );
    expect(change('frisbee-frenzy', (motion) => void (motion.frame.legZ = 3.7))).toMatch(/frame/);
    expect(change('frisbee-frenzy', (motion) => void delete motion.disc)).toMatch(/either rows/);
  });
});
