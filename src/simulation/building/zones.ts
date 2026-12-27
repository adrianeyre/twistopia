/** The theme of each tile that is in a zone, by tile. A change makes a new object. */
export type Zones = Readonly<Record<number, string>>;

/** One tile that goes into a zone, or comes out of one. */
export interface ZoneChange {
  readonly key: number;
  readonly before: string | null;
  readonly after: string | null;
}

/** Works out which tiles change, or says why nothing does. No theme means taking tiles out. */
export function zoneChanges(
  zones: Zones,
  theme: string | null,
  keys: readonly number[],
): ZoneChange[] | string {
  const changes = [...new Set(keys)].flatMap((key): ZoneChange[] => {
    const before = zones[key] ?? null;
    return before === theme ? [] : [{ key, before, after: theme }];
  });
  if (changes.length > 0) return changes;
  return theme === null ? 'There is no zone here.' : 'All of this is in that zone already.';
}

export function withZones(
  zones: Zones,
  changes: readonly ZoneChange[],
  side: 'before' | 'after' = 'after',
): Zones {
  const next: Record<number, string> = { ...zones };
  for (const change of changes) {
    const theme = change[side];
    if (theme === null) Reflect.deleteProperty(next, change.key);
    else next[change.key] = theme;
  }
  return next;
}
