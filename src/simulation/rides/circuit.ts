import {
  add,
  cross,
  distance as between,
  dot,
  length,
  normalise,
  scale,
  subtract,
} from '../vector.ts';
import type { Vector } from '../vector.ts';
import { facing } from './frame.ts';
import type { Frame } from './frame.ts';

/**
 * Closed circuits that boats, trains and chairs go round. A circuit is a list of corners with each
 * one rounded off, and a timetable says how far round something is at any moment.
 */

/** A place that a circuit turns or slopes at. `radius` is that of the bend that rounds it off. */
export interface Corner extends Vector {
  readonly radius: number;
}

/** What became of one corner. */
export interface Bend {
  /** Metres along the circuit to the middle of the bend. */
  readonly distance: number;
  /** Smaller than was asked for, if there was no room. Infinite where the way is straight on. */
  readonly radius: number;
  /** The middle of the circle that it follows. Undefined where the way is straight on. */
  readonly centre: Vector | undefined;
  readonly from: number;
  readonly to: number;
}

export interface Circuit {
  /** Metres all the way round. */
  readonly length: number;
  /** One for each corner. */
  readonly bends: readonly Bend[];
  /** Any distance will do. It wraps round, and can be negative. */
  at(distance: number): { readonly position: Vector; readonly forward: Vector };
  /** The same place, with its right and its up. It is always as near to upright as it can be. */
  frame(distance: number): Frame;
}

interface Piece {
  readonly from: number;
  readonly length: number;
  readonly start: Vector;
  readonly along: Vector;
  /** For a bend: towards the middle of its circle, and how far that is. */
  readonly inwards: Vector | undefined;
  readonly radius: number;
}

const STRAIGHT = 1e-5;
const wrap = (value: number, size: number) => ((value % size) + size) % size;

/** Rounds off every corner. The circuit begins at the first one, which must be on a straight. */
export function layCircuit(corners: readonly Corner[]): Circuit {
  const count = corners.length;
  const corner = (index: number) => corners[wrap(index, count)] as Corner;
  const edges = corners.map((here, index) => {
    const way = subtract(corner(index + 1), here);
    const size = length(way);
    return { size, along: size > STRAIGHT ? scale(way, 1 / size) : { x: 1, y: 0, z: 0 } };
  });
  const edge = (index: number) => edges[wrap(index, count)] as (typeof edges)[number];
  // How much of the straights on each side a bend uses up, for every metre of its radius.
  const reach = corners.map((_, index) => {
    const turn = Math.min(1, Math.max(-1, dot(edge(index - 1).along, edge(index).along)));
    return turn > 1 - STRAIGHT ** 2 ? 0 : Math.sqrt((1 - turn) / Math.max(1e-9, 1 + turn));
  });
  const wanted = corners.map(({ radius }, index) => radius * (reach[index] as number));
  const crowding = edges.map(({ size }, index) =>
    Math.min(1, size / Math.max(1e-9, (wanted[index] ?? 0) + (wanted[(index + 1) % count] ?? 0))),
  );
  const trims = wanted.map(
    (trim, index) =>
      trim * Math.min(crowding[index] as number, crowding[wrap(index - 1, count)] as number),
  );

  const pieces: Piece[] = [];
  const bends: Bend[] = [];
  let total = 0;
  const push = (piece: Omit<Piece, 'from'>) => {
    if (piece.length <= 1e-9) return;
    pieces.push({ ...piece, from: total });
    total += piece.length;
  };
  corners.forEach((here, index) => {
    const [before, after] = [edge(index - 1).along, edge(index)];
    const trim = trims[index] as number;
    const from = total;
    if (trim > 1e-6) {
      const radius = trim / (reach[index] as number);
      const inwards = normalise(subtract(after.along, scale(before, dot(after.along, before))));
      const start = subtract(here, scale(before, trim));
      push({
        start,
        along: before,
        inwards,
        radius,
        length: radius * 2 * Math.atan(reach[index] as number),
      });
      const centre = add(start, scale(inwards, radius));
      bends.push({ distance: (from + total) / 2, radius, centre, from, to: total });
    } else {
      const radius = (reach[index] as number) > 0 ? 0 : Infinity;
      bends.push({ distance: total, radius, centre: undefined, from, to: total });
    }
    const next = trims[(index + 1) % count] as number;
    push({
      start: add(here, scale(after.along, trim)),
      along: after.along,
      inwards: undefined,
      radius: Infinity,
      length: after.size - trim - next,
    });
  });

  const at = (distance: number) => {
    const place = wrap(distance, total);
    let [low, high] = [0, pieces.length - 1];
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if ((pieces[middle] as Piece).from <= place) low = middle;
      else high = middle - 1;
    }
    const { from, start, along, inwards, radius } = pieces[low] as Piece;
    if (!inwards) return { position: add(start, scale(along, place - from)), forward: along };
    const angle = (place - from) / radius;
    const [ahead, aside] = [Math.sin(angle), 1 - Math.cos(angle)];
    return {
      position: add(start, add(scale(along, ahead * radius), scale(inwards, aside * radius))),
      forward: add(scale(along, 1 - aside), scale(inwards, ahead)),
    };
  };
  return {
    length: total,
    bends,
    at,
    frame: (distance) => {
      const { position, forward } = at(distance);
      return facing(position, forward);
    },
  };
}

/**
 * Something with wheels at both ends, such as a carriage. Each end follows the circuit by itself,
 * so a long car cuts across the inside of a bend as a real one does.
 */
export function carriedAt(circuit: Circuit, distance: number, wheelbase: number): Frame {
  if (wheelbase <= 0) return circuit.frame(distance);
  const front = circuit.at(distance + wheelbase / 2).position;
  const back = circuit.at(distance - wheelbase / 2).position;
  const middle = scale(add(front, back), 0.5);
  return facing(middle, subtract(front, back));
}

/** How far round something is at each moment of a lap. */
export interface Timetable {
  /** Seconds from setting off to being back. */
  readonly duration: number;
  /** Metres since it set off. It waits at the end when its time is up. */
  at(seconds: number): number;
  /** Metres per second. */
  speed(seconds: number): number;
  /** Seconds after setting off that it passes a place. */
  when(distance: number): number;
}

export interface Pace {
  /** The speed it would like at a place, in metres per second. */
  readonly speed: (distance: number) => number;
  /** The most that its speed may change by there, in metres per second for each second. */
  readonly change: (distance: number) => number;
  /** The speed that it sets off and comes back at. 0 for something that stops. */
  readonly ends: number;
}

/** Metres between the places where the speed is worked out. */
const STEP = 0.1;

/**
 * Goes round once, speeding up and slowing down gently. `lasting` stretches or shortens the whole
 * lap to an exact number of seconds.
 */
export function timetable(circuitLength: number, pace: Pace, lasting?: number): Timetable {
  const steps = Math.max(2, Math.ceil(circuitLength / STEP));
  const size = circuitLength / steps;
  const speeds = Array.from({ length: steps + 1 }, (_, step) => pace.speed(step * size));
  speeds[0] = Math.min(speeds[0] as number, pace.ends);
  speeds[steps] = Math.min(speeds[steps] as number, pace.ends);
  const limit = (step: number, from: number) => {
    const most = Math.sqrt(from ** 2 + 2 * pace.change(step * size) * size);
    speeds[step] = Math.min(speeds[step] as number, most);
  };
  for (let step = 1; step <= steps; step++) limit(step, speeds[step - 1] as number);
  for (let step = steps - 1; step >= 0; step--) limit(step, speeds[step + 1] as number);

  const times = [0];
  for (let step = 1; step <= steps; step++) {
    const sum = Math.max(1e-6, (speeds[step] as number) + (speeds[step - 1] as number));
    times.push((times[step - 1] as number) + (2 * size) / sum);
  }
  const natural = times[steps] as number;
  const stretch = (lasting ?? natural) / natural;
  /** The step before a time, and the seconds since then. */
  const find = (seconds: number) => {
    const time = Math.min(natural, Math.max(0, seconds / stretch));
    let [low, high] = [0, steps - 1];
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if ((times[middle] as number) <= time) low = middle;
      else high = middle - 1;
    }
    const [a, b] = [speeds[low] as number, speeds[low + 1] as number];
    const gain = (b - a) / ((times[low + 1] as number) - (times[low] as number));
    return { step: low, since: time - (times[low] as number), from: a, gain };
  };
  return {
    duration: natural * stretch,
    at: (seconds) => {
      const { step, since, from, gain } = find(seconds);
      return Math.min(circuitLength, step * size + from * since + (gain * since ** 2) / 2);
    },
    speed: (seconds) => {
      if (seconds < 0 || seconds > natural * stretch) return 0;
      const { since, from, gain } = find(seconds);
      return (from + gain * since) / stretch;
    },
    when: (distance) => {
      const place = Math.min(steps, Math.max(0, distance / size));
      const step = Math.min(steps - 1, Math.floor(place));
      const [a, b] = [times[step] as number, times[step + 1] as number];
      return (a + (b - a) * (place - step)) * stretch;
    },
  };
}

/** How far apart two cars that leave one after another ever get, at the least. */
export function closestGap(
  circuitLength: number,
  table: Timetable,
  { interval, lap }: { readonly interval: number; readonly lap: number },
): number {
  let least = Infinity;
  const place = (seconds: number) => table.at(wrap(seconds, lap));
  for (let time = 0; time < lap; time += 0.1) {
    least = Math.min(least, wrap(place(time + interval) - place(time), circuitLength));
  }
  return interval >= lap - 1e-6 ? circuitLength : least;
}

/** How sharply a circuit turns or slopes at one place, as 1 / radius. */
export function sharpness(circuit: Circuit, distance: number): number {
  const reach = 0.25;
  const [a, b] = [circuit.at(distance - reach).forward, circuit.at(distance + reach).forward];
  return length(cross(a, b)) / (reach * 2);
}

/** The nearest that a point comes to the middle line, measured along the ground. */
export function strayFrom(circuit: Circuit, point: Vector, near: number, within: number): number {
  let least = Infinity;
  for (let away = -within; away <= within; away += 0.1) {
    const { position } = circuit.at(near + away);
    least = Math.min(least, between({ ...position, y: 0 }, { ...point, y: 0 }));
  }
  return least;
}
