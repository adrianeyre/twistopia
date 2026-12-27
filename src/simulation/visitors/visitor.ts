import type { Keeps } from '../carrying.ts';
import type { Vector } from '../vector.ts';
import type { Needs } from './needs.ts';
import type { Thought } from './thoughts.ts';

export type VisitorGoal =
  | { readonly kind: 'wander' }
  | { readonly kind: 'attraction' | 'stall' | 'facility'; readonly id: number }
  | { readonly kind: 'home' };

export type VisitorActivity =
  /** Coming up to the gate from outside. */
  | 'arriving'
  | 'walking'
  /** Crossing the grass back to the nearest path. */
  | 'returning'
  | 'queueing'
  | 'boarding'
  | 'riding'
  /** Walking from a seat to the exit. */
  | 'alighting'
  | 'buying'
  /** Walking to a place at a Facility, or standing there. */
  | 'using'
  | 'sitting'
  /** Out of sight, in the toilets or first aid. */
  | 'inside'
  /** Going out through the gate. */
  | 'departing';

/** Anybody who walks about the park. */
export interface Walker {
  readonly id: number;
  x: number;
  y: number;
  z: number;
  /** Radians. 0 faces -Z, and positive turns left. */
  heading: number;
  /** Metres walked in all, which times their steps. */
  walked: number;
  /** The path tile they are walking to. */
  tile: number;
  previous: number;
  /** Points still to visit in a straight line, for activities that leave the path. */
  route: Vector[];
  /** Metres per second. A foot spa makes a slow walker faster. */
  pace: number;
}

/**
 * A simulated guest. Plain data that only simulation code changes. Their number also decides how
 * they look, so nothing about looks needs saving.
 */
export interface Visitor extends Walker {
  activity: VisitorActivity;
  goal: VisitorGoal;
  /** Pennies left to spend. */
  money: number;
  /** How dear a price they accept, where 1 is a typical Visitor. */
  readonly generosity: number;
  /** From 0 to 100. Settings for all of these are in `needs.ts`. */
  happiness: number;
  readonly needs: Needs;
  /** Newest first. */
  thoughts: readonly Thought[];
  /** The Ride intensity they like best, and how far from it they will go. */
  readonly likes: number;
  readonly tolerance: number;
  /** Seconds they are willing to wait in a queue. */
  readonly patience: number;
  /** How long this queue has felt, in seconds. */
  waited: number;
  /** The step on which an entertainer last cheered them up. */
  entertainedAt: number;
  /** True once they have read a park map. */
  knowsPark: boolean;
  /** The step by which they drop their rubbish, if they have any and find no bin. */
  dropAt: number | null;
  goHomeAt: number;
  chooseAt: number;
  lastRide: number;
  /** Something to eat or drink, until it is finished. */
  carrying: { readonly product: string; readonly until: number } | null;
  /** Whatever they have bought or won, for the rest of their visit. */
  keeps: Keeps;
  /** True if they paid to go in front of others in every queue. */
  fastPass: boolean;
  /** Games they have played, won or lost. */
  games: number;
}

/** Keeps a crowd spread over the width of the path. Each Visitor always walks in the same lane. */
export function laneOf(id: number): { x: number; z: number } {
  const spread = (salt: number) => {
    const mixed = Math.imul(id ^ salt, 0x9e3779b1) >>> 0;
    return (mixed / 4294967296 - 0.5) * 1.9;
  };
  return { x: spread(0x51ab), z: spread(0x3c6e) };
}

/**
 * How little a Visitor minds the rain, from 0 up to 1. In weather that halves the demand for a Ride,
 * the hardier half of them still go on it.
 */
export const hardinessOf = (id: number): number =>
  (Math.imul(id ^ 0x77e1, 0x9e3779b1) >>> 0) / 4294967296;

/** Whether a Visitor is somebody who wants what one Stall sells, from 0 for the keenest up to 1. */
export function fancyOf(id: number, stall: string): number {
  let mixed = id ^ 0x2f6b;
  for (let index = 0; index < stall.length; index++) {
    mixed = Math.imul(mixed ^ stall.charCodeAt(index), 0x01000193);
  }
  return ((Math.imul(mixed ^ (mixed >>> 15), 0x9e3779b1) >>> 8) & 0xffffff) / 16777216;
}

const TURNING = 0.16;

/** Walks towards a point. Returns true on arrival. */
export function moveTowards(visitor: Walker, target: Vector, metres: number): boolean {
  const [dx, dy, dz] = [target.x - visitor.x, target.y - visitor.y, target.z - visitor.z];
  const flat = Math.hypot(dx, dz);
  const distance = Math.hypot(flat, dy);
  if (flat > 0.01) {
    const wanted = Math.atan2(-dx, -dz);
    const turn = Math.atan2(Math.sin(wanted - visitor.heading), Math.cos(wanted - visitor.heading));
    visitor.heading += turn * TURNING;
  }
  if (distance <= metres) {
    visitor.x = target.x;
    visitor.y = target.y;
    visitor.z = target.z;
    visitor.walked += distance;
    return true;
  }
  const share = metres / distance;
  visitor.x += dx * share;
  visitor.y += dy * share;
  visitor.z += dz * share;
  visitor.walked += metres;
  return false;
}
