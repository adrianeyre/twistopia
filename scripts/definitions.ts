import { readFileSync, readdirSync } from 'node:fs';
import { basename, join } from 'node:path';
import type { ZodType } from 'zod';
import {
  blueprintSchema,
  facilitySchema,
  rideSchema,
  scenarioSchema,
  scenerySchema,
  stallSchema,
  themeSchema,
} from '../src/simulation/content/schema.ts';
import type {
  FacilityDefinition,
  RideDefinition,
  SceneryDefinition,
  Theme,
} from '../src/simulation/content/schema.ts';
import { motionOf } from '../src/simulation/rides/engines.ts';

/** Rules for the JSON files that describe Rides, Stalls, scenery and Blueprints (ADR 0005). */

const SCHEMAS: Readonly<Record<string, ZodType>> = {
  rides: rideSchema,
  stalls: stallSchema,
  facilities: facilitySchema,
  scenery: scenerySchema,
  blueprints: blueprintSchema,
  themes: themeSchema,
  scenarios: scenarioSchema,
};

/** An entrance must touch one side of the Ride, from the outside. */
function touchesSide({ size }: RideDefinition, { x, z }: { x: number; z: number }): boolean {
  const across = x >= 0 && x < size.width;
  const along = z >= 0 && z < size.depth;
  return (across && (z === -1 || z === size.depth)) || (along && (x === -1 || x === size.width));
}

function rideProblems(ride: RideDefinition): string[] {
  const problems = motionOf(ride).problems();
  for (const door of ['entrance', 'exit'] as const) {
    if (!touchesSide(ride, ride[door])) problems.push(`the ${door} must touch the Ride's edge`);
  }
  if (ride.entrance.x === ride.exit.x && ride.entrance.z === ride.exit.z) {
    problems.push('the entrance and exit cannot share a tile');
  }
  return problems;
}

function facilityProblems({ pose, places, capacity }: FacilityDefinition): string[] {
  // People inside a building, or passing a bin, can share a place.
  return pose === 'sit' && places.length !== capacity
    ? [`there are ${places.length} places to sit, but room for ${capacity}`]
    : [];
}

/** Checks one definition. Returns every problem found, in words. */
export function definitionProblems(kind: string, id: string, value: unknown): string[] {
  const schema = SCHEMAS[kind];
  if (!schema) return [`there is no schema for "${kind}"`];
  const result = schema.safeParse(value);
  if (!result.success) {
    return result.error.issues.map(({ path, message }) =>
      path.length > 0 ? `${path.join('.')}: ${message}` : message,
    );
  }
  const problems =
    (result.data as { id: string }).id === id ? [] : ['the ID must match the file name'];
  if (kind === 'rides') problems.push(...rideProblems(result.data as RideDefinition));
  if (kind === 'facilities') problems.push(...facilityProblems(result.data as FacilityDefinition));
  return problems;
}

export interface DefinitionFile {
  readonly kind: string;
  readonly id: string;
  readonly path: string;
  readonly text: string;
}

export function readDefinitions(folder: string): DefinitionFile[] {
  return Object.keys(SCHEMAS).flatMap((kind) =>
    readdirSync(join(folder, kind))
      .filter((file) => file.endsWith('.json'))
      .map((file) => {
        const path = join(folder, kind, file);
        return { kind, id: basename(file, '.json'), path, text: readFileSync(path, 'utf8') };
      }),
  );
}

/** A theme only names its scenery, so every name has to lead somewhere sensible. */
function themeProblems(theme: Theme, files: readonly DefinitionFile[]): string[] {
  const scenery = (id: string) => {
    const file = files.find((other) => other.kind === 'scenery' && other.id === id);
    return file && (JSON.parse(file.text) as SceneryDefinition);
  };
  const all = [theme.fence, theme.lamp, ...theme.scenery];
  const problems = all
    .filter((id) => !scenery(id))
    .map((id) => `there is no scenery called "${id}"`);
  if (new Set(all).size < all.length) problems.push('some scenery is listed twice');
  if (scenery(theme.fence)?.placing === 'ground') problems.push('the fence must go on an edge');
  if (scenery(theme.lamp)?.light === undefined) problems.push('the lamp must give light');
  return problems;
}

export function checkDefinitions(files: readonly DefinitionFile[]): string[] {
  const seen = new Map<string, string>();
  return files.flatMap(({ kind, id, path, text }) => {
    const problems: string[] = [];
    const other = seen.get(id);
    if (other) problems.push(`the ID is already used by ${other}`);
    seen.set(id, path);
    try {
      const value: unknown = JSON.parse(text);
      const found = definitionProblems(kind, id, value);
      problems.push(...found);
      if (kind === 'themes' && found.length === 0) {
        problems.push(...themeProblems(value as Theme, files));
      }
    } catch (error) {
      problems.push(`could not be read: ${String(error)}`);
    }
    return problems.map((problem) => `${path}: ${problem}`);
  });
}
