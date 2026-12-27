import type { PlacedObject } from '../building/objects.ts';
import type { Ground } from '../building/ground.ts';
import type { Paths } from '../building/paths.ts';
import { Obstacles } from '../coaster/supports.ts';
import type { TrackFrame } from '../coaster/track.ts';
import type { Vector } from '../vector.ts';
import { isOnPosts } from './track-kinds.ts';
import { isOnGround } from './way.ts';
import type { Way } from './way.ts';

/** Something that holds a beam or a cable up. */
export interface Pylon {
  readonly foot: Vector;
  /** Where the beam or cable is. Posts stand under a beam, and beside a cable or an airship. */
  readonly top: Vector;
  /** Flat unit vector the way that trains go. */
  readonly forward: { readonly x: number; readonly z: number };
  /** For the wheel that takes a cable round a bend: how big it is. Its post is in the middle. */
  readonly wheel: number | undefined;
}

/** Metres between pylons, where nothing is in the way. */
const SPACING = { beam: 9, trestle: 7.5, cable: 14, air: 18 } as const;
/** Places to try, in metres either side, when something is in the way. */
const SHIFTS = [0, 1, -1, 2, -2, 3, -3];
/** From a cable to the post beside it, which clears the chairs. */
export const ARM = 1.55;
/** The least room between a post and the middle of any other part of the cable. */
const CLEAR = 1.45;

/** What a pylon has to keep out of the way of. Left out, the way stands in an empty field. */
export interface Around {
  readonly objects: readonly PlacedObject[];
  readonly paths: Paths;
  readonly ground: Ground;
  /** The Ride that the way belongs to. */
  readonly own: PlacedObject;
}

/**
 * Works out where the pylons stand. They follow from the way and from what else is in the park, so
 * they are never saved, and the Player never has to place one.
 */
export function pylonsOf(way: Way, around?: Around): Pylon[] {
  const { frames, spacing, route, definition } = way;
  const { kind, halfWidth } = definition.motion.track;
  if (isOnGround(way)) return [];
  const spaced = SPACING[kind as keyof typeof SPACING];
  // A beacon stands clear of the airships, however wide they are.
  const arm = kind === 'air' ? halfWidth + 1 : ARM;
  const clear = kind === 'air' ? halfWidth + 0.8 : CLEAR;
  const obstacles =
    around && new Obstacles(around.objects, around.paths, around.ground, around.own);
  const groundAt = (x: number, z: number) => around?.ground.heightAt(x, z) ?? 0;
  const frameNear = (distance: number) =>
    frames[
      ((Math.round(distance / spacing) % frames.length) + frames.length) % frames.length
    ] as TrackFrame;

  const make = (distance: number, side: number, wheel?: number): Pylon | undefined => {
    const { position, right, forward } = frameNear(distance);
    const [x, z] = [position.x + right.x * side, position.z + right.z * side];
    const foot = { x, y: groundAt(x, z), z };
    const isBlocked = obstacles?.isBlocked({ foot, top: { ...position, x, z } }) ?? false;
    const isInWay =
      side !== 0 &&
      wheel === undefined &&
      frames.some(({ position: other }) => Math.hypot(other.x - x, other.z - z) < clear);
    if (isBlocked || isInWay) return undefined;
    const flat = Math.hypot(forward.x, forward.z) || 1;
    return {
      foot,
      top: position,
      forward: { x: forward.x / flat, z: forward.z / flat },
      wheel,
    };
  };

  const pylons: Pylon[] = [];
  const isStation = (distance: number) => way.isInStation(Math.round(distance / spacing));
  const wheels: { from: number; to: number }[] = [];
  if (kind === 'cable') {
    for (const { distance, radius, centre, from, to } of route.circuit.bends) {
      if (!centre) continue;
      const before = route.circuit.at(from).forward;
      const after = route.circuit.at(to).forward;
      // Which side the middle of the bend is on.
      const side = before.x * after.z - before.z * after.x > 0 ? 1 : -1;
      const pylon = make(distance, side * radius, radius);
      if (pylon) pylons.push(pylon);
      wheels.push({ from: from - 3, to: to + 3 });
    }
  }
  const { length } = route.circuit;
  const first = (definition.size.width * 3) / 2 + 1.2;
  const count = Math.max(1, Math.round((length - first * 2) / spaced));
  for (let index = 0; index <= count; index++) {
    const distance = first + ((length - first * 2) * index) / count;
    if (wheels.some(({ from, to }) => distance > from && distance < to)) continue;
    let found: Pylon | undefined;
    for (const shift of SHIFTS) {
      if (isStation(distance + shift)) continue;
      const sides = isOnPosts(kind) ? [0] : [arm, -arm];
      for (const side of sides) found ??= make(distance + shift, side);
      if (found) break;
    }
    if (found) pylons.push(found);
  }
  return pylons;
}
