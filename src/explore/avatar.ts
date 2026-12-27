import { pushOut } from './colliders.ts';
import type { Collider } from './colliders.ts';

export const AVATAR_RADIUS = 0.35;
export const AVATAR_HEIGHT = 1.8;
/** A brisk walk, in metres per second. */
export const WALKING_SPEED = 4.5;

/** The longest frame that is played in full. Longer ones slow the Avatar instead of jumping. */
const LONGEST_FRAME_SECONDS = 0.25;
/** Short enough that the Avatar cannot cross a thin wall in one go. */
const LONGEST_MOVE_SECONDS = 0.05;

export interface GroundPosition {
  readonly x: number;
  readonly z: number;
  /** Their height, which tells a tunnel from the hill above it. */
  readonly y?: number;
}

/** Which way the Player is pressing. Each value is -1, 0 or 1. */
export interface WalkInput {
  readonly forward: number;
  readonly right: number;
}

export interface Park {
  readonly bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  readonly colliders: readonly Collider[];
  /** The height of the ground or path. Left out where everything is level. */
  heightAt?(x: number, z: number, from?: number): number;
  /** True where nobody can stand, such as in a lake. */
  isBarred?(x: number, z: number, height: number): boolean;
}

/** The highest step up or down that the Avatar can take. Higher edges act as railings. */
const HIGHEST_STEP = 0.45;

/** Turns key presses into a direction on the ground. A yaw of 0 looks along -Z. */
export function walkDirection(input: WalkInput, yaw: number): GroundPosition | undefined {
  const size = Math.hypot(input.forward, input.right);
  if (size === 0) return undefined;
  const forward = input.forward / size;
  const right = input.right / size;
  return {
    x: right * Math.cos(yaw) - forward * Math.sin(yaw),
    z: -right * Math.sin(yaw) - forward * Math.cos(yaw),
  };
}

/** Moves the Avatar for one drawn frame, stopping at solid objects and the edge of the park. */
export function walk(
  start: GroundPosition,
  input: WalkInput,
  yaw: number,
  frameSeconds: number,
  park: Park,
): GroundPosition {
  const direction = walkDirection(input, yaw);
  if (!direction) return start;
  const seconds = Math.min(frameSeconds, LONGEST_FRAME_SECONDS);
  const moves = Math.ceil(seconds / LONGEST_MOVE_SECONDS);
  // A stick that is only pushed a little walks slowly.
  const speed = WALKING_SPEED * Math.min(1, Math.hypot(input.forward, input.right));
  const distance = moves > 0 ? (speed * seconds) / moves : 0;

  const heightAt = (x: number, z: number, from: number) => park.heightAt?.(x, z, from) ?? 0;
  // Far away objects cannot matter in one frame.
  const near = park.colliders.filter((collider) => isNear(collider, start, distance * moves + 2));
  let { x, z } = start;
  let y = start.y ?? park.heightAt?.(x, z) ?? 0;
  for (let move = 0; move < moves; move++) {
    let next = { x: x + direction.x * distance, z: z + direction.z * distance };
    // A few passes settle the Avatar in corners, where leaving one object enters another.
    for (let pass = 0; pass < 4; pass++) {
      for (const collider of near) {
        next = pushOut(next, AVATAR_RADIUS, AVATAR_HEIGHT, collider, heightAt(next.x, next.z, y));
      }
    }
    const floor = heightAt(next.x, next.z, y);
    const isStep = Math.abs(floor - heightAt(x, z, y)) <= HIGHEST_STEP;
    if (isStep && isFree(next, park, floor, near)) {
      ({ x, z } = next);
      y = floor;
    }
  }
  return { x, y, z };
}

function isNear(collider: Collider, { x, z }: GroundPosition, reach: number): boolean {
  return collider.shape === 'box'
    ? x > collider.min.x - reach &&
        x < collider.max.x + reach &&
        z > collider.min.z - reach &&
        z < collider.max.z + reach
    : Math.hypot(x - collider.x, z - collider.z) < collider.radius + reach;
}

export function isFree(
  { x, y, z }: GroundPosition,
  park: Park,
  floor = park.heightAt?.(x, z, y) ?? 0,
  colliders = park.colliders,
): boolean {
  const { bounds } = park;
  return (
    x >= bounds.minX + AVATAR_RADIUS &&
    x <= bounds.maxX - AVATAR_RADIUS &&
    z >= bounds.minZ + AVATAR_RADIUS &&
    z <= bounds.maxZ - AVATAR_RADIUS &&
    !park.isBarred?.(x, z, floor) &&
    colliders.every((collider) => {
      const moved = pushOut({ x, z }, AVATAR_RADIUS, AVATAR_HEIGHT, collider, floor);
      return Math.hypot(moved.x - x, moved.z - z) < 0.01;
    })
  );
}
