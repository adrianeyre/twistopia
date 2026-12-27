import { add, cross, mix, normalise, scale, UP } from '../vector.ts';
import type { Vector } from '../vector.ts';

/** A stretch of track, measured in metres along the track. */
export interface Stretch {
  readonly from: number;
  readonly to: number;
}

export interface LiftStretch extends Stretch {
  /** Speed of the lift chain, in metres per second. */
  readonly speed: number;
}

export interface BrakeStretch extends Stretch {
  /** The brakes slow the train to this speed, in metres per second. */
  readonly speed: number;
}

export interface StationStretch extends Stretch {
  /** Where the middle of the front car stops. */
  readonly stopAt: number;
}

export interface LaunchStretch extends Stretch {
  /** The drive pushes the train up to this speed, in metres per second. */
  readonly speed: number;
  /** How quickly it speeds the train up, in m/s². */
  readonly push: number;
}

/** The position and direction of the track at one distance along it. */
export interface TrackFrame {
  readonly position: Vector;
  /** Unit vector along the direction of travel. */
  readonly forward: Vector;
  /** Unit vector out of the seat, including banking. */
  readonly up: Vector;
  /** Unit vector to the rider's right. */
  readonly right: Vector;
  /** Points to the inside of the curve. Its length is 1 / radius. */
  readonly curvature: Vector;
  /**
   * Set only where the train goes upside down: the level direction it was heading in before. A
   * camera that must not roll looks this way instead.
   */
  readonly calm?: Vector;
}

/** A closed circuit. Its frames are the same distance apart all the way round. */
export interface Track {
  readonly length: number;
  readonly station: StationStretch;
  readonly lifts: readonly LiftStretch[];
  readonly brakes: readonly BrakeStretch[];
  readonly launches: readonly LaunchStretch[];
  readonly frames: readonly TrackFrame[];
}

/** Banking in degrees. Positive leans the train to its right. */
export function frameFrom(
  position: Vector,
  forward: Vector,
  bank: number,
  curvature: Vector,
): TrackFrame {
  const levelRight = normalise(cross(forward, UP));
  const levelUp = cross(levelRight, forward);
  const angle = (bank * Math.PI) / 180;
  const up = add(scale(levelUp, Math.cos(angle)), scale(levelRight, Math.sin(angle)));
  return { position, forward, up, right: cross(forward, up), curvature };
}

function at<T>(items: readonly T[], index: number): T {
  const item = items[((index % items.length) + items.length) % items.length];
  if (item === undefined) throw new Error('The list is empty');
  return item;
}

/** Brings any distance, including a negative one, into the range from 0 to the track's length. */
export function wrapDistance(track: Track, distance: number): number {
  const wrapped = distance % track.length;
  return wrapped < 0 ? wrapped + track.length : wrapped;
}

export function mixFrames(a: TrackFrame, b: TrackFrame, amount: number): TrackFrame {
  const forward = normalise(mix(a.forward, b.forward, amount));
  const right = normalise(cross(forward, mix(a.up, b.up, amount)));
  const calm = a.calm ?? b.calm;
  return {
    position: mix(a.position, b.position, amount),
    forward,
    right,
    up: cross(right, forward),
    curvature: mix(a.curvature, b.curvature, amount),
    ...(calm && { calm }),
  };
}

export function frameAt(track: Track, distance: number): TrackFrame {
  const position = (wrapDistance(track, distance) / track.length) * track.frames.length;
  const index = Math.floor(position);
  return mixFrames(at(track.frames, index), at(track.frames, index + 1), position - index);
}

export function isWithin(stretch: Stretch, distance: number): boolean {
  return distance >= stretch.from && distance <= stretch.to;
}
