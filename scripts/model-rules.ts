import type { Document } from '@gltf-transform/core';
import type { Blueprint, RideDefinition } from '../src/simulation/content/schema.ts';
import { styleOf } from '../src/simulation/coaster/styles.ts';
import { motionOf } from '../src/simulation/rides/engines.ts';
import { trianglesIn } from './models/pipeline.ts';

/** Rules for the files in public/models (PRD 8.3). */

/** The most that one Ride's models may add up to. */
export const LARGEST_RIDE_BYTES = 5 * 1024 * 1024;
export const FEWEST_LEVELS = 3;

export interface ModelFacts {
  readonly bytes: number;
  /** The most detailed first. */
  readonly levels: readonly { readonly triangles: number; readonly parts: readonly string[] }[];
}

export function factsOf(document: Document, bytes: number): ModelFacts {
  const nodes = document
    .getRoot()
    .listNodes()
    .filter((node) => /^lod\d+$/.test(node.getName()))
    .sort((a, b) => a.getName().localeCompare(b.getName()));
  return {
    bytes,
    levels: nodes.map((node) => ({
      triangles: trianglesIn(node),
      parts: node.listChildren().map((child) => child.getName()),
    })),
  };
}

/** One thing that the game draws, and the models and moving parts that it needs. */
export interface Subject {
  readonly name: string;
  readonly models: readonly { readonly model: string; readonly parts: readonly string[] }[];
}

/** The parts come from the engine, so a model can never fall out of step with the motion. */
export const rideSubject = (ride: RideDefinition): Subject => ({
  name: ride.name,
  models: [
    {
      model: ride.model,
      parts: [
        ...new Set([
          'static',
          ...(ride.interior ? ['inside'] : []),
          ...motionOf(ride)
            .parts(0)
            .map(({ part }) => part),
        ]),
      ],
    },
  ],
});

export const coasterSubject = ({ name, style, theme }: Blueprint): Subject => ({
  name,
  models: [
    {
      model: theme.car,
      parts: ['car', 'nose', ...(styleOf(style).spin === undefined ? [] : ['cab'])],
    },
    { model: theme.station, parts: ['static'] },
    ...(theme.shed?.crown ? [{ model: theme.shed.crown, parts: ['static'] }] : []),
    ...Object.values(theme.scenes).flatMap((scene) =>
      scene.kind === 'model' ? [{ model: scene.model, parts: ['static'] }] : [],
    ),
  ],
});

function modelProblems(model: string, { levels }: ModelFacts, parts: readonly string[]): string[] {
  const problems: string[] = [];
  if (levels.length < FEWEST_LEVELS) {
    problems.push(`${model}: has ${levels.length} detail levels, but needs ${FEWEST_LEVELS}.`);
  }
  levels.forEach(({ triangles, parts: found }, index) => {
    const finer = levels[index - 1];
    if (finer && triangles >= finer.triangles) {
      problems.push(`${model}: detail level ${index} is not simpler than the one before it.`);
    }
    for (const part of parts) {
      if (!found.includes(part)) problems.push(`${model}: level ${index} has no "${part}" part.`);
    }
  });
  return problems;
}

/** Returns every problem found, in words. */
export function findModelProblems(
  subjects: readonly Subject[],
  facts: ReadonlyMap<string, ModelFacts>,
): string[] {
  return subjects.flatMap(({ name, models }) => {
    const problems = models.flatMap(({ model, parts }) => {
      const found = facts.get(model);
      return found
        ? modelProblems(model, found, parts)
        : [`${name}: public/models/${model}.glb is missing.`];
    });
    const bytes = models.reduce((sum, { model }) => sum + (facts.get(model)?.bytes ?? 0), 0);
    if (bytes > LARGEST_RIDE_BYTES) {
      const megabytes = (bytes / 1024 / 1024).toFixed(1);
      problems.push(`${name}: its models add up to ${megabytes} MB. The limit is 5 MB.`);
    }
    return problems;
  });
}
