import { groundTiles, hasStation, trackOf } from '../building/objects.ts';
import type { PlacedCoaster, PlacedObject } from '../building/objects.ts';
import type { Ground } from '../building/ground.ts';
import type { Paths } from '../building/paths.ts';
import { tileAt, tileKey } from '../grid.ts';
import { wayOf } from '../rides/way.ts';
import type { Vector } from '../vector.ts';
import { STATION_LENGTH } from './pieces.ts';
import { sceneTiles } from './scenes.ts';
import { shedOf } from './shed.ts';
import { spaceOf, styleOf } from './styles.ts';

/** One upright of a Coaster's supports, from the ground to the track. */
export interface Leg {
  readonly foot: Vector;
  readonly top: Vector;
}

/** A frame that holds the track up at one place. */
export interface Bent {
  /** Metres along the track. */
  readonly distance: number;
  /** The middle of the track, on the underside of its beams. */
  readonly top: Vector;
  /** Flat unit vector to the right of the track. */
  readonly right: { readonly x: number; readonly z: number };
  /**
   * One or two legs, or none where something is in the way of both. A steel column can stand to one
   * side, and then an arm joins it to the track.
   */
  readonly legs: readonly Leg[];
}

/** Places to try, in metres either side, when something is in the way. */
const SHIFTS = [0, 0.8, -0.8, 1.6, -1.6];
const HALF_WIDTH = 0.95;
/** How far each leg leans out, for every metre of height. */
const SPLAY = 0.085;
const WIDE = 2.6;
const WIDE_SPLAY = 0.16;
/** Room that a train needs either side of a lower track. */
const CLEARANCE = 1.75;
const LOWEST_FRAME = 0.35;
/** Steel columns this tall get a second leg, which leans out as a prop. */
const PROPPED = 13;
/** Places for a steel column, in metres to the side of the track, with the best first. */
const BESIDE = [0, 1.9, -1.9, 2.8, -2.8, 3.8, -3.8];
/** The same for a train that hangs, which swings out under the track. */
const CLEAR = [2.7, -2.7, 3.5, -3.5, 4.5, -4.5];

/**
 * The middles of the trains on a Ride's route, all the way along it, or of a train on a Coaster.
 * `isRail` finds the rails of a Coaster instead.
 */
function* placesOf(object: PlacedObject, isRail = false): Generator<Vector> {
  if (object.kind === 'coaster') {
    const { frames } = trackOf(object);
    const above = isRail ? 0 : styleOf(object.style).build.hangs ? -TRAIN.above * 1.5 : TRAIN.above;
    for (let index = 0; index < frames.length; index += 6) {
      const { position, up } = frames[index] as (typeof frames)[number];
      yield {
        x: position.x + up.x * above,
        y: position.y + up.y * above,
        z: position.z + up.z * above,
      };
    }
    return;
  }
  const way = wayOf(object);
  if (!way) return;
  const { above: over, below } = way.definition.motion.track;
  for (const { position } of way.frames) yield { ...position, y: position.y + (over - below) / 2 };
}

/** Remembers what stands on the ground, and where track passes low enough to hit a leg. */
export class Obstacles {
  readonly #tiles = new Set<number>();
  readonly #track = new Map<number, Vector[]>();

  /** `except` leaves out the track of the object that the legs are for. */
  constructor(
    objects: readonly PlacedObject[],
    paths: Paths,
    ground: Ground,
    except?: PlacedObject,
    own = except?.id,
  ) {
    // Nothing can stand in a lake or a cutting.
    for (const [key, { water }] of Object.entries(ground.land)) {
      if (water) this.#tiles.add(Number(key));
    }
    for (const key of ground.digs.keys()) this.#tiles.add(key);
    for (const key of Object.keys(paths)) this.#tiles.add(Number(key));
    for (const object of objects) {
      for (const tile of groundTiles(object)) this.#tiles.add(tileKey(tile));
      if (object.kind === 'coaster') {
        for (const key of sceneTiles(object)) this.#tiles.add(key);
        // A Coaster's supports stand inside its own building.
        if (object.id !== own) for (const key of shedOf(object)?.tiles ?? []) this.#tiles.add(key);
      }
      if (object.id === except?.id) continue;
      for (const position of placesOf(object, true)) {
        const key = tileKey(tileAt(position.x, position.z));
        const list = this.#track.get(key);
        if (list) list.push(position);
        else this.#track.set(key, [position]);
      }
    }
  }

  isBlocked({ foot, top }: Leg): boolean {
    if (this.#tiles.has(tileKey(tileAt(foot.x, foot.z)))) return true;
    for (const dx of [-3, 0, 3]) {
      for (const dz of [-3, 0, 3]) {
        const near = this.#track.get(tileKey(tileAt(foot.x + dx, foot.z + dz)));
        for (const { x, y, z } of near ?? []) {
          // The leg's place at the height of that track.
          if (y > top.y - 1.2) continue;
          const share = Math.max(0, (y - foot.y) / (top.y - foot.y));
          const across = x - (foot.x + (top.x - foot.x) * share);
          const along = z - (foot.z + (top.z - foot.z) * share);
          if (Math.hypot(across, along) < CLEARANCE) return true;
        }
      }
    }
    return false;
  }
}

/** The middle of a train above the rails, and the room to keep round it, in metres. */
const TRAIN = { above: 0.75, room: 1.4 } as const;

/** Knows where trains go, so that no beam is ever fixed across the way of one. */
export class TrainRoom {
  readonly #places = new Map<number, Vector[]>();

  constructor(objects: readonly PlacedObject[]) {
    for (const object of objects) {
      for (const place of placesOf(object)) {
        const key = tileKey(tileAt(place.x, place.z));
        const list = this.#places.get(key);
        if (list) list.push(place);
        else this.#places.set(key, [place]);
      }
    }
  }

  /** True if a beam between two points stays out of the way of every train. */
  isClear(from: Vector, to: Vector): boolean {
    const [dx, dy, dz] = [to.x - from.x, to.y - from.y, to.z - from.z];
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy, dz) / 0.6));
    for (let step = 0; step <= steps; step++) {
      const share = step / steps;
      const [x, y, z] = [from.x + dx * share, from.y + dy * share, from.z + dz * share];
      for (const east of [-TRAIN.room, TRAIN.room]) {
        for (const south of [-TRAIN.room, TRAIN.room]) {
          const near = this.#places.get(tileKey(tileAt(x + east, z + south)));
          if (near?.some((place) => Math.hypot(place.x - x, place.y - y, place.z - z) < TRAIN.room))
            return false;
        }
      }
    }
    return true;
  }
}

/** Finds room for a steel column: straight under the track if it can, or beside it with an arm. */
function columnUnder(
  top: Vector,
  across: { readonly x: number; readonly z: number },
  height: number,
  up: Vector,
  obstacles: Obstacles,
  ground: Ground,
  hangs: boolean,
): Leg[] {
  const place = (aside: number, lean = 0): Leg => {
    const [x, z] = [top.x + across.x * aside, top.z + across.z * aside];
    const foot = { x: x + across.x * lean, z: z + across.z * lean };
    return {
      top: { x, y: top.y, z },
      foot: { x: foot.x, y: ground.heightAt(foot.x, foot.z), z: foot.z },
    };
  };
  // On its side or upside down, the train is where the column would be, so it stands behind.
  const behind = (hangs ? 1 : -1) * Math.sign(up.x * across.x + up.z * across.z) || 1;
  const isTipped = up.y < 0.55 || hangs;
  const spots = isTipped
    ? (hangs ? CLEAR : BESIDE.slice(1)).toSorted(
        (a, b) => Number(b * behind > 0) - Number(a * behind > 0),
      )
    : BESIDE;
  for (const aside of spots) {
    const column = place(aside);
    if (obstacles.isBlocked(column)) continue;
    if (height < PROPPED) return [column];
    const prop = [1, -1]
      .map((side) => place(aside, side * height * 0.2))
      .find((leg) => !obstacles.isBlocked(leg));
    return prop ? [column, prop] : [column];
  }
  return [];
}

/**
 * Works out the frames that hold up a Coaster. They follow from the track and from what else is in
 * the park, so they are never saved, and the Player never has to place one.
 */
export function supportsOf(
  coaster: PlacedCoaster,
  objects: readonly PlacedObject[],
  paths: Paths,
  ground: Ground,
): Bent[] {
  const track = trackOf(coaster);
  const { supports, spacing, depth: below, hangs = false } = styleOf(coaster.style).build;
  const depth = hangs ? -below : below;
  const obstacles = new Obstacles(objects, paths, ground, undefined, coaster.id);
  const bents: Bent[] = [];
  let index = 0;
  const frameNear = (distance: number) => {
    while (index > 0 && (track.distances[index] ?? 0) > distance) index--;
    while (index < track.frames.length - 1 && (track.distances[index] ?? 0) < distance) index++;
    return track.frames[index];
  };
  const bentAt = (distance: number): Bent | undefined => {
    const frame = frameNear(distance);
    if (!frame) return undefined;
    const { position, right, up, calm } = frame;
    const flat = Math.hypot(right.x, right.z) || 1;
    const across = { x: right.x / flat, z: right.z / flat };
    const top = {
      x: position.x - up.x * depth,
      y: position.y - up.y * depth,
      z: position.z - up.z * depth,
    };
    const height = top.y - ground.heightAt(top.x, top.z);
    if (height < LOWEST_FRAME || (hangs && height < spaceOf(coaster.style).below)) return undefined;
    if (supports === 'column') {
      const legs = columnUnder(top, across, height, up, obstacles, ground, hangs);
      return { distance, top, right: across, legs };
    }
    // Beside a loop or corkscrew the legs stand well clear of the train.
    const reach = calm ? WIDE + height * WIDE_SPLAY : HALF_WIDTH + height * SPLAY;
    const legs = [-1, 1].flatMap((side) => {
      const out = side * HALF_WIDTH;
      const foot = { x: top.x + across.x * side * reach, z: top.z + across.z * side * reach };
      const leg = {
        top: { x: top.x + right.x * out, y: top.y + right.y * out, z: top.z + right.z * out },
        foot: { x: foot.x, y: ground.heightAt(foot.x, foot.z), z: foot.z },
      };
      return obstacles.isBlocked(leg) ? [] : [leg];
    });
    return { distance, top, right: across, legs };
  };
  const first = hasStation(coaster) ? STATION_LENGTH + spacing / 2 : spacing / 2;
  for (let distance = first; distance < track.length; distance += spacing) {
    let best: Bent | undefined;
    for (const shift of SHIFTS) {
      const place = distance + shift;
      if (place < first - 1 || place > track.length) continue;
      const bent = bentAt(place);
      if (bent && bent.legs.length > (best?.legs.length ?? -1)) best = bent;
      if (!bent || bent.legs.length === 2 || (supports === 'column' && bent.legs.length > 0)) break;
    }
    if (best) bents.push(best);
  }
  return bents;
}
