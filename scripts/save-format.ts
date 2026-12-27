/** Rules that keep saved parks opening in every later version of the game. See CONTRIBUTING.md. */

/** What `save-format.json` holds. */
export interface SaveRecord {
  readonly version: number;
  /** Every ID that a saved park may mention, by kind. An ID stays here for good. */
  readonly ids: Readonly<Record<string, readonly string[]>>;
  /** The schema of a saved park. */
  readonly format: unknown;
}

export interface SaveFacts extends SaveRecord {
  readonly oldest: number;
  readonly migrations: number;
  /** The versions that have a sample file. */
  readonly samples: readonly number[];
}

const RECORD = 'Then run "pnpm run saves:record".';

/** Compares the game with what was recorded for its save version. Returns every problem found. */
export function findSaveProblems(recorded: SaveRecord, now: SaveFacts): string[] {
  const problems: string[] = [];
  const isSame = JSON.stringify(recorded.format) === JSON.stringify(now.format);
  if (!isSame && now.version === recorded.version) {
    problems.push(
      `The saved form of a park has changed, but SAVE_VERSION is still ${now.version}. ` +
        `Raise it, and add a step to migrate.ts. ${RECORD}`,
    );
  } else if (now.version !== recorded.version) {
    problems.push(`Version ${now.version} is not recorded yet. ${RECORD}`);
  }
  if (now.version < recorded.version) problems.push('SAVE_VERSION must never go down.');
  if (now.migrations !== now.version - now.oldest) {
    problems.push(
      `migrate.ts has ${now.migrations} step(s), but needs ${now.version - now.oldest}: one for each version before ${now.version}.`,
    );
  }
  for (let version = now.oldest; version <= now.version; version++) {
    if (!now.samples.includes(version)) {
      problems.push(`There is no sample file for version ${version}. ${RECORD}`);
    }
  }
  for (const [kind, ids] of Object.entries(recorded.ids)) {
    for (const id of ids) {
      if (now.ids[kind]?.includes(id)) continue;
      problems.push(`${kind}: "${id}" has gone. Saved parks refer to it, so put it back.`);
    }
  }
  for (const [kind, ids] of Object.entries(now.ids)) {
    const added = ids.filter((id) => !recorded.ids[kind]?.includes(id));
    if (added.length > 0) {
      problems.push(`${kind}: ${added.join(', ')} is new. Run "pnpm run saves:record".`);
    }
  }
  return problems;
}

/** Says why this version cannot be recorded, or undefined if it can. */
export function recordProblem(
  recorded: SaveRecord | undefined,
  now: SaveFacts,
): string | undefined {
  if (!recorded || now.version > recorded.version) return undefined;
  if (now.version < recorded.version) return 'SAVE_VERSION must never go down.';
  const isSame = JSON.stringify(recorded.format) === JSON.stringify(now.format);
  return isSame
    ? undefined
    : `The saved form of a park has changed, so raise SAVE_VERSION above ${now.version} first.`;
}
