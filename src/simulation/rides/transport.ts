import { TILE } from '../grid.ts';
import type { Size, Tile } from '../grid.ts';
import type { DefinitionFor } from '../content/schema.ts';
import type { Vector } from '../vector.ts';
import { carriedAt, closestGap, layCircuit, timetable } from './circuit.ts';
import type { Circuit, Corner, Timetable } from './circuit.ts';
import { carTimes, smoothstep } from './engine.ts';
import type { PartPose, RideEngine } from './engine.ts';
import { facing, move, partAt, radians, seatAt, turn } from './frame.ts';
import { isGroundKind } from './track-kinds.ts';
import type { Frame } from './frame.ts';

type Definition = DefinitionFor<'transport'>;
type Motion = Definition['motion'];

const STEPS_PER_SECOND = 60;
/** Clear track that has to be left between one train and the next. */
const CLEAR = 1;
/** Metres between the places where a route is checked, and drawn. */
const STEP = 0.5;
/** Track this far apart along the route may be side by side, but never nearer. */
const BESIDE = 0.4;

/** Everything about a route that stays the same until the Player changes it. */
export interface Route {
  /** It begins in the middle of the station, and it is flat, at the height of the ground. */
  readonly circuit: Circuit;
  readonly table: Timetable;
  readonly trains: number;
  /** Seconds between trains. */
  readonly interval: number;
  /** Metres from one end of a train to the other. */
  readonly trainLength: number;
  /** The least distance between the middles of two trains. */
  readonly gap: number;
  /** The height of the track at a place on it. */
  heightAt(distance: number): number;
}

/** The middle of a tile that is named from the Ride's own first tile, in metres. */
const spotOf = ({ x, z }: Tile, { width, depth }: Size) => ({
  x: (x + 0.5 - width / 2) * TILE,
  y: 0,
  z: (z + 0.5 - depth / 2) * TILE,
});

function layRoute({ motion, size }: Definition): Circuit {
  const { leaves, returns, course, limits } = motion;
  const start: Corner = { x: 0, y: 0, z: spotOf(leaves, size).z, radius: 0 };
  // Pressing twice on one tile, or on the tile where the route begins, adds nothing.
  const tiles = [leaves, ...course, returns].filter((tile, index, all) => {
    const before = all[index - 1];
    return !before || before.x !== tile.x || before.z !== tile.z;
  });
  const corners = tiles.map((tile) => ({ ...spotOf(tile, size), radius: limits.bend }));
  return layCircuit([start, ...corners]);
}

/** Metres from the middle of a train to its furthest end. */
const halfTrain = ({ train }: Motion) =>
  Math.max(...train.map(({ behind, length }) => Math.abs(behind) + length / 2));

function planRoute(definition: Definition): Route {
  const { motion, size } = definition;
  const { speed, track, loading, boarding } = motion;
  const circuit = layRoute(definition);
  const { length } = circuit;
  const platform = (size.width * TILE) / 2;
  const isMoving = loading === 'moving';
  const natural = timetable(length, {
    speed: (distance) =>
      isMoving && Math.min(distance, length - distance) < platform - 0.5
        ? speed.platform
        : speed.open,
    change: () => speed.change,
    ends: isMoving ? speed.platform : 0,
  });
  const needed = natural.duration + (isMoving ? 0 : boarding);
  const trainLength = halfTrain(motion) * 2;
  // As many trains as the time between them allows, but never so many that they could touch.
  let trains = Math.min(motion.trains, Math.max(1, Math.floor(needed / motion.interval + 1e-6)));
  for (; ; trains--) {
    const interval = Math.ceil((needed / trains) * STEPS_PER_SECOND - 1e-6) / STEPS_PER_SECOND;
    const lap = interval * trains;
    const table = isMoving
      ? timetable(
          length,
          {
            speed: (distance) => natural.speed(natural.when(distance)),
            change: () => speed.change * 4,
            ends: speed.platform,
          },
          lap,
        )
      : natural;
    const gap = closestGap(length, table, { interval, lap });
    if (gap < trainLength + CLEAR && trains > 1) continue;
    const climb = ((track.open - track.station) * 1.5) / track.slope;
    return {
      circuit,
      table,
      trains,
      interval,
      trainLength,
      gap,
      heightAt: (distance) => {
        const place = ((distance % length) + length) % length;
        const out = Math.min(place, length - place) - platform;
        if (climb === 0) return track.station;
        return track.station + (track.open - track.station) * smoothstep(out / Math.abs(climb));
      },
    };
  }
}

const known = new WeakMap<Motion, Route>();

export function routeOf(definition: Definition): Route {
  let route = known.get(definition.motion);
  if (!route) {
    route = planRoute(definition);
    known.set(definition.motion, route);
  }
  return route;
}

/** The top of the track at one place, facing the way that trains go. */
export function trackFrame({ circuit, heightAt }: Route, distance: number): Frame {
  const { position, forward } = circuit.at(distance);
  const rise = heightAt(distance + 0.1) - heightAt(distance - 0.1);
  return facing({ ...position, y: heightAt(distance) }, { ...forward, y: rise / 0.2 });
}

/** Metres that a train has gone since it set off `seconds` ago. */
function goneAt({ motion }: Definition, { table, interval, trains }: Route, seconds: number) {
  // Where nothing stops, a chair comes in at the same pace that it goes out.
  return table.at(
    motion.loading === 'moving' && seconds < 0 ? seconds + interval * trains : seconds,
  );
}

/** One car of a train that set off `seconds` ago. It stands or hangs on the top of the track. */
export function carAt(definition: Definition, seconds: number, car: number): Frame {
  const route = routeOf(definition);
  const { motion } = definition;
  const { behind, wheelbase, hangs } = motion.train[car] as Motion['train'][number];
  const { circuit, heightAt } = route;
  const place = goneAt(definition, route, seconds) - behind;
  if (hangs || wheelbase === 0) {
    const { position, forward } = circuit.at(place);
    return facing({ ...position, y: heightAt(place) }, forward);
  }
  const flat = carriedAt(circuit, place, wheelbase);
  const [front, back] = [heightAt(place + wheelbase / 2), heightAt(place - wheelbase / 2)];
  const { x, z } = flat.z;
  return facing(
    { ...flat.at, y: (front + back) / 2 },
    { x: -x * wheelbase, y: front - back, z: -z * wheelbase },
  );
}

/** The wheels, paddles and propellers of a train that set off `seconds` ago. */
function wheelsAt(definition: Definition, seconds: number): PartPose[] {
  const route = routeOf(definition);
  const { length } = route.circuit;
  const share = goneAt(definition, route, seconds) / length;
  return (definition.motion.wheels ?? []).map(({ part, car, x, y, z, radius, axis = 'x' }) => {
    // Whole turns, so that each is back where it began after every lap.
    const turns = Math.max(1, Math.round(length / (Math.PI * 2 * radius)));
    const hub = move(carAt(definition, seconds, car), x, y, z);
    return partAt(part, turn(hub, axis, -share * turns * Math.PI * 2));
  });
}

/** Why the Player cannot have a route, or undefined if they can. The park has rules of its own. */
export function routeProblem(definition: Definition): string | undefined {
  const { motion, size } = definition;
  const { limits, course, track } = motion;
  if (course.length === 0) return 'Add at least one corner.';
  if (course.length > limits.corners) return `A route can have ${limits.corners} corners at most.`;
  const route = routeOf(definition);
  const { circuit } = route;
  if (circuit.length > limits.length) {
    return `This route is ${Math.round(circuit.length)} m long. The longest allowed is ${limits.length} m.`;
  }
  if (circuit.bends.some(({ radius }) => radius < limits.tightest - 1e-6)) {
    return 'That bend is too tight. Leave more room between the corners.';
  }
  const count = Math.ceil(circuit.length / STEP);
  const points = Array.from({ length: count }, (_, index) => circuit.at(index * STEP).position);
  const [halfWide, halfDeep] = [(size.width * TILE) / 2, (size.depth * TILE) / 2];
  const reach = track.halfWidth;
  for (const [index, { x, z }] of points.entries()) {
    const out = Math.min(index, count - index) * STEP;
    const isInStation = out <= halfWide + reach * 1.5;
    if (!isInStation && Math.abs(x) < halfWide + reach && Math.abs(z) < halfDeep + reach) {
      return 'The route would run into its own station.';
    }
    for (let other = index + 1; other < count; other++) {
      const apart = (other - index) * STEP;
      if (Math.min(apart, circuit.length - apart) < reach * 5) continue;
      const there = points[other] as Vector;
      if (Math.hypot(there.x - x, there.z - z) < reach * 2 + BESIDE) {
        return 'The route would run into itself.';
      }
    }
  }
  return undefined;
}

/** What a route costs on top of the usual one, in pennies. Shorter ones cost no less. */
export function routeCost(definition: Definition, usual: Definition): number {
  const more = routeOf(definition).circuit.length - routeOf(usual).circuit.length;
  return Math.round(Math.max(0, more)) * definition.motion.limits.cost;
}

export const transport: RideEngine<'transport'> = {
  flow: 'by-car',
  interval: (definition) => routeOf(definition).interval,
  seats: ({ motion }) => motion.seats.length,
  cars: (definition) => routeOf(definition).trains,
  boarding: ({ motion }) => motion.boarding,
  duration: (definition) => {
    const { interval, trains } = routeOf(definition);
    return interval * trains - definition.motion.boarding;
  },

  seatPose(definition, seat, seconds) {
    const place = definition.motion.seats[seat];
    if (!place) throw new Error(`${definition.name} has no seat ${seat}`);
    const car = carAt(definition, seconds, place.car);
    return seatAt(turn(move(car, place.x, place.y, place.z), 'y', radians(place.faces)));
  },

  parts(definition, seconds) {
    const { interval, trains } = routeOf(definition);
    const { train, boarding } = definition.motion;
    return carTimes(seconds, { cars: trains, interval, boarding }).flatMap(({ seconds: since }) => [
      ...train.map(({ part }, car) => partAt(part, carAt(definition, since, car))),
      ...wheelsAt(definition, since),
    ]);
  },

  ends: ({ motion: { seats, train } }) => {
    const at = (car: number) => seats.findIndex((seat) => seat.car === car);
    const cars = train.flatMap((_, car) => (at(car) >= 0 ? [car] : []));
    return { front: Math.max(0, at(cars[0] ?? 0)), back: Math.max(0, at(cars.at(-1) ?? 0)) };
  },

  problems(definition) {
    const { motion, size, duration } = definition;
    const { leaves, returns, train, seats, loading, track } = motion;
    const problems: string[] = [];
    const route = routeOf(definition);
    const wrong = routeProblem(definition);
    if (wrong) problems.push(wrong);
    if (leaves.z !== returns.z || leaves.z < 0 || leaves.z >= size.depth) {
      problems.push('the platform must be a straight line through the Ride');
    }
    if (leaves.x < size.width || returns.x > -1) problems.push('the route must leave on the right');
    const room = Math.min(leaves.x + 0.5 - size.width, -0.5 - returns.x) * TILE;
    if (motion.limits.bend > room + 1e-6)
      problems.push('the first bend would begin in the station');
    if (seats.some(({ car }) => !train[car])) problems.push('a seat is in a car that is not there');
    if (motion.wheels?.some(({ car }) => !train[car])) {
      problems.push('a wheel is on a car that is not there');
    }
    if (route.gap < route.trainLength + CLEAR) problems.push('trains would run into each other');
    if (route.trainLength > size.width * TILE) problems.push('a train is longer than its platform');
    if (loading === 'moving' && motion.boarding * motion.speed.platform > size.width * TILE) {
      problems.push('people would still be getting on after the platform ends');
    }
    train.slice(1).forEach(({ behind, length }, index) => {
      const ahead = train[index] as Motion['train'][number];
      if (behind - ahead.behind < (length + ahead.length) / 2) problems.push('two cars overlap');
    });
    if (!isGroundKind(track.kind) && track.open - track.below < 2.8) {
      problems.push('there is no room for people to walk underneath');
    }
    const real = transport.duration(definition);
    if (Math.abs(real - duration) > 1) problems.push(`the duration should be ${Math.round(real)}`);
    return problems;
  },
};
