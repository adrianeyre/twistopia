import {
  DIRECTIONS,
  beside,
  isInPark,
  tileAt,
  tileKey,
  tileMiddle,
  tileOf,
  toPark,
} from '../grid.ts';
import type { Tile } from '../grid.ts';
import { length, mix, subtract } from '../vector.ts';
import type { Vector } from '../vector.ts';
import { facilityDefinition } from '../content/catalogue.ts';
import { isQueueDecoration } from './edges.ts';
import { Ground } from './ground.ts';
import { counterOf, doorwaysOf, isAttraction } from './objects.ts';
import type { Attraction, Doorways, PlacedFacility, PlacedObject, PlacedStall } from './objects.ts';
import type { Built } from './occupancy.ts';
import { GATE_KEY, neighbourKey, pathNeighbours, queueLine } from './paths.ts';
import type { Paths } from './paths.ts';
import { owns } from './plots.ts';
import type { Plots } from './plots.ts';

/** Space for each person in a queue, in metres. */
export const QUEUE_SPACING = 0.75;

/** A line to stand in, measured in metres from its front. */
export interface Line {
  readonly points: readonly Vector[];
  readonly length: number;
  /** How many people it holds. */
  readonly capacity: number;
}

function lineThrough(points: readonly Vector[]): Line {
  let total = 0;
  points.forEach((point, index) => {
    const before = points[index - 1];
    if (before) total += length(subtract(point, before));
  });
  return { points, length: total, capacity: Math.floor(total / QUEUE_SPACING) };
}

export function pointOnLine({ points }: Line, metres: number): Vector {
  let left = Math.max(0, metres);
  for (let index = 1; index < points.length; index++) {
    const [a, b] = [points[index - 1] as Vector, points[index] as Vector];
    const size = length(subtract(b, a));
    if (left <= size) return size > 0 ? mix(a, b, left / size) : a;
    left -= size;
  }
  return points.at(-1) ?? { x: 0, y: 0, z: 0 };
}

export interface AttractionLayout {
  readonly doorways: Doorways | undefined;
  readonly line: Line;
  /** The path tile where people join the queue. Undefined if the entrance is not connected. */
  readonly entry: number | undefined;
  /** The path tile that riders come out on. Undefined if the exit is not connected. */
  readonly exit: number | undefined;
  /** The share of its queue line that has something to look at, from 0 to 1. */
  readonly decorated: number;
  /** What the Player needs to fix, in plain words. */
  readonly warnings: readonly string[];
}

export interface FacilityLayout {
  /** The path tile in front of it. */
  readonly entry: number | undefined;
  /** Where the people who use it stand or sit. */
  readonly places: readonly Vector[];
  readonly warnings: readonly string[];
}

export interface StallLayout {
  readonly line: Line;
  /** The path tile in front of the counter. */
  readonly entry: number | undefined;
  readonly warnings: readonly string[];
}

/**
 * What follows from where things are: which paths join up, how to get around, and where to queue.
 * It holds no state of its own, so it can be thrown away and worked out again at any time.
 */
export class ParkLayout {
  readonly paths: Paths;
  readonly ground: Ground;
  readonly plots: Plots;
  /** Every path tile that can be walked to from the gate. */
  readonly connected: ReadonlySet<number>;
  readonly #neighbours = new Map<number, readonly number[]>();
  readonly #distances = new Map<number, ReadonlyMap<number, number>>();
  readonly #attractions = new Map<number, AttractionLayout>();
  readonly #stalls = new Map<number, StallLayout>();
  readonly #facilities = new Map<number, FacilityLayout>();
  readonly #decorated: ReadonlySet<number>;

  constructor({ objects, paths, land, plots }: Built) {
    this.plots = plots;
    this.paths = paths;
    this.ground = new Ground(land, objects, paths);
    this.#decorated = new Set(objects.filter(isQueueDecoration).map(tileKey));
    this.connected = new Set(this.distancesTo(GATE_KEY).keys());
    for (const object of objects) {
      if (isAttraction(object)) this.#attractions.set(object.id, this.#attraction(object));
      if (object.kind === 'stall') this.#stalls.set(object.id, this.#stall(object));
      if (object.kind === 'facility') this.#facilities.set(object.id, this.#facility(object));
    }
  }

  neighbours(key: number): readonly number[] {
    let found = this.#neighbours.get(key);
    if (!found) {
      found = pathNeighbours(this.paths, key);
      this.#neighbours.set(key, found);
    }
    return found;
  }

  /** The number of tiles to walk to one place from everywhere that joins it. */
  distancesTo(target: number): ReadonlyMap<number, number> {
    const known = this.#distances.get(target);
    if (known) return known;
    const distances = new Map<number, number>();
    if (this.paths[target]?.kind === 'path') distances.set(target, 0);
    // A Map can grow while it is read, so this visits the nearest tiles first.
    for (const [key, distance] of distances) {
      for (const next of this.neighbours(key)) {
        if (!distances.has(next)) distances.set(next, distance + 1);
      }
    }
    this.#distances.set(target, distances);
    return distances;
  }

  /** The next tile on the shortest way, or undefined if there is no way. */
  towards(from: number, target: number): number | undefined {
    const distances = this.distancesTo(target);
    const here = distances.get(from);
    if (here === undefined || here === 0) return undefined;
    return this.neighbours(from).find((next) => distances.get(next) === here - 1);
  }

  attraction(id: number): AttractionLayout | undefined {
    return this.#attractions.get(id);
  }

  stall(id: number): StallLayout | undefined {
    return this.#stalls.get(id);
  }

  facility(id: number): FacilityLayout | undefined {
    return this.#facilities.get(id);
  }

  /** The nearest connected tile, by walking, that passes a test. */
  findNearest(from: number, isWanted: (key: number) => boolean): number | undefined {
    const seen = new Set(this.connected.has(from) ? [from] : []);
    for (const key of seen) {
      if (isWanted(key)) return key;
      for (const next of this.neighbours(key)) seen.add(next);
    }
    return undefined;
  }

  /** The height that people walk at. `from` is how high they are now, if that is known. */
  heightAt(x: number, z: number, from?: number): number {
    return this.ground.heightAt(x, z, from);
  }

  /**
   * Finds a way over the grass to a connected path, keeping out of lakes and cuttings. Returns
   * undefined if there is none.
   */
  wayToPath(
    x: number,
    z: number,
  ): { readonly tile: number; readonly points: Vector[] } | undefined {
    const nearest = this.nearestPath(x, z);
    const goal = tileMiddle(tileOf(nearest));
    const steps = Math.ceil(Math.hypot(goal.x - x, goal.z - z) / 1.5);
    const isClear = Array.from({ length: steps }, (_, index) => index / steps).every((share) =>
      this.#isDry(tileAt(x + (goal.x - x) * share, z + (goal.z - z) * share)),
    );
    if (isClear) return { tile: nearest, points: [] };
    const start = tileAt(x, z);
    if (!isInPark(start)) return undefined;
    const cameFrom = new Map<number, number | undefined>([[tileKey(start), undefined]]);
    for (const key of cameFrom.keys()) {
      if (this.connected.has(key)) {
        const points: Vector[] = [];
        for (let step = cameFrom.get(key); step !== undefined; step = cameFrom.get(step)) {
          points.unshift(this.middleOf(step));
        }
        return { tile: key, points };
      }
      DIRECTIONS.forEach((_, direction) => {
        const tile = beside(tileOf(key), direction);
        const next = tileKey(tile);
        if (isInPark(tile) && !cameFrom.has(next) && this.#isDry(tile)) cameFrom.set(next, key);
      });
    }
    return undefined;
  }

  /** True where people can walk over the grass of the park, or on a path. */
  #isDry(tile: Tile): boolean {
    const key = tileKey(tile);
    if (this.paths[key]) return true;
    if (!owns(this.plots, tile)) return false;
    return !this.ground.isWet(key) && !this.ground.isCutting(key);
  }

  /** The connected path tile nearest to a point. There is always one, because of the gate. */
  nearestPath(x: number, z: number): number {
    let best = GATE_KEY;
    let least = Infinity;
    for (const key of this.connected) {
      const middle = tileMiddle(tileOf(key));
      const distance = (middle.x - x) ** 2 + (middle.z - z) ** 2;
      if (distance < least) {
        least = distance;
        best = key;
      }
    }
    return best;
  }

  middleOf(key: number): Vector {
    const { x, z } = tileMiddle(tileOf(key));
    return { x, y: this.heightAt(x, z), z };
  }

  #isConnectedPath(tile: Tile): boolean {
    return this.connected.has(tileKey(tile));
  }

  /** Halfway between two tiles, which is where a slope between them is halfway too. */
  #edgeBetween(a: number, b: number): Vector {
    return mix(this.middleOf(a), this.middleOf(b), 0.5);
  }

  #attraction(object: Attraction): AttractionLayout {
    const doorways = doorwaysOf(object);
    if (!doorways) {
      return {
        doorways,
        line: lineThrough([]),
        entry: undefined,
        exit: undefined,
        decorated: 0,
        warnings: ['It has no station, so nobody can get on.'],
      };
    }
    const { entrance, exit } = doorways;
    const first = tileKey(entrance.tile);
    const queue = this.#sameLevel(first, object) ? queueLine(this.paths, first) : [];
    const warnings: string[] = [];
    let entry: number | undefined;
    const points: Vector[] = [entrance.gate];

    if (queue.length > 0) {
      const last = queue.at(-1) as number;
      queue.forEach((key, index) => {
        const before = queue[index - 1];
        if (before !== undefined) points.push(this.#edgeBetween(before, key));
        points.push(this.middleOf(key));
      });
      for (let direction = 0; direction < 4 && entry === undefined; direction++) {
        const next = neighbourKey(last, direction);
        if (next === undefined || !this.connected.has(next)) continue;
        const [a, b] = [this.paths[last], this.paths[next]];
        if (a && b && Math.abs(a.level - b.level) <= 1) entry = next;
      }
      if (entry === undefined) warnings.push('Its queue line does not reach a path from the gate.');
      else points.push(this.#edgeBetween(last, entry));
    } else if (this.#isConnectedPath(entrance.tile) && this.#sameLevel(first, object)) {
      entry = first;
      points.push(this.middleOf(first));
    } else {
      points.push(this.middleOf(first));
      warnings.push('Its entrance is not connected to a path from the gate.');
    }
    const exitKey = tileKey(exit.tile);
    const exitWorks = this.#isConnectedPath(exit.tile) && this.#sameLevel(exitKey, object);
    if (!exitWorks) warnings.push('Its exit is not connected to a path from the gate.');
    return {
      doorways,
      line: lineThrough(points),
      entry,
      exit: exitWorks ? exitKey : undefined,
      decorated:
        queue.length > 0
          ? queue.filter((key) => this.#decorated.has(key)).length / queue.length
          : 0,
      warnings,
    };
  }

  #sameLevel(key: number, object: PlacedObject): boolean {
    const tile = this.paths[key];
    return tile !== undefined && Math.abs(tile.level - object.level) <= 1;
  }

  #facility(facility: PlacedFacility): FacilityLayout {
    const { size, places } = facilityDefinition(facility.definition);
    const { tile } = counterOf(facility);
    const key = tileKey(tile);
    const works = this.#isConnectedPath(tile) && this.#sameLevel(key, facility);
    return {
      entry: works ? key : undefined,
      places: places.map((place) => toPark(facility, size, place)),
      warnings: works ? [] : ['It does not face a path from the gate.'],
    };
  }

  #stall(stall: PlacedStall): StallLayout {
    const { tile, gate } = counterOf(stall);
    const key = tileKey(tile);
    const works = this.#isConnectedPath(tile) && this.#sameLevel(key, stall);
    const outside = tileMiddle(tile);
    // Everybody waits inside the one tile in front of the counter.
    const away = { x: (outside.x - gate.x) / 1.5, z: (outside.z - gate.z) / 1.5 };
    const at = (metres: number): Vector => {
      const [x, z] = [gate.x + away.x * metres, gate.z + away.z * metres];
      return { x, y: this.heightAt(x, z), z };
    };
    return {
      line: lineThrough([at(0.55), at(2.85)]),
      entry: works ? key : undefined,
      warnings: works ? [] : ['Its counter does not face a path from the gate.'],
    };
  }
}
