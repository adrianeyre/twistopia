import { BLUEPRINTS, FACILITIES, RIDES, STALLS } from './content/catalogue.ts';
import type { Research, TrackPiece } from './content/schema.ts';
import { COASTER_STYLES } from './coaster/styles.ts';
import type { Buildable } from './building/objects.ts';
import { rulesOf } from './modes.ts';
import { post } from './money.ts';
import { tell } from './news.ts';
import type { ParkState } from './state.ts';

/** One thing that Career can unlock. */
export interface ResearchItem {
  readonly id: string;
  readonly name: string;
  readonly kind: 'Ride' | 'Coaster' | 'Stall' | 'Facility' | 'Track';
  readonly research: Research;
}

/** Kinds of track that are more than a plain piece. */
const TRACK: readonly ResearchItem[] = [
  {
    id: 'launch',
    name: 'Launch track',
    kind: 'Track',
    research: { cost: 120_000, after: ['wooden'] },
  },
  { id: 'loop', name: 'Loop', kind: 'Track', research: { cost: 150_000, after: ['launch'] } },
  {
    id: 'corkscrew',
    name: 'Corkscrew',
    kind: 'Track',
    research: { cost: 180_000, after: ['loop'] },
  },
  {
    id: 'barrel-roll',
    name: 'Barrel roll',
    kind: 'Track',
    research: { cost: 180_000, after: ['loop'] },
  },
];

/**
 * The whole tree. Rides, Stalls and Facilities join it through their own definitions, so a new one
 * needs no change here.
 */
export const RESEARCH_TREE: readonly ResearchItem[] = [
  ...RIDES.map(({ id, name, research }) => ({ id, name, research, kind: 'Ride' as const })),
  ...BLUEPRINTS.map(({ id, name, research }) => ({ id, name, research, kind: 'Coaster' as const })),
  ...(Object.entries(COASTER_STYLES) as [string, { name: string; research: Research }][]).map(
    ([id, { name, research }]) => ({ id, name, research, kind: 'Coaster' as const }),
  ),
  ...STALLS.map(({ id, name, research }) => ({ id, name, research, kind: 'Stall' as const })),
  ...FACILITIES.map(({ id, name, research }) => ({
    id,
    name,
    research,
    kind: 'Facility' as const,
  })),
  ...TRACK,
];

const BY_ID = new Map(RESEARCH_TREE.map((item) => [item.id, item]));
export const researchItem = (id: string): ResearchItem | undefined => BY_ID.get(id);

/** The most that can be spent each month, in pennies, and the steps that it goes up in. */
export const HIGHEST_BUDGET = 500_000;
export const BUDGET_STEP = 10_000;

export interface ResearchState {
  /** Pennies for each month. */
  budget: number;
  current: string | null;
  /** Pennies spent so far on each unfinished item. */
  spent: Record<string, number>;
  done: readonly string[];
}

export const newResearch = (): ResearchState => ({ budget: 0, current: null, spent: {}, done: [] });

type Unlocks = Pick<ParkState, 'mode'> & { readonly research: Pick<ResearchState, 'done'> };

/** Anything that is not in the tree, such as scenery, is always unlocked. */
export function isUnlocked({ mode, research }: Unlocks, id: string): boolean {
  const { hasResearch, isLimited } = rulesOf({ mode });
  const item = researchItem(id);
  if (isLimited) return !item || research.done.includes(id);
  if (!hasResearch) return true;
  return !item || item.research === 'start' || research.done.includes(id);
}

/** True if an item can be researched now. */
export function isWithinReach(state: Unlocks, id: string): boolean {
  const item = researchItem(id);
  return (
    item !== undefined &&
    !isUnlocked(state, id) &&
    item.research !== 'start' &&
    item.research.after.every((before) => isUnlocked(state, before))
  );
}

const NOT_HERE = 'You cannot build this in this scenario.';

/** Says what unlocks an item, or undefined if it is not locked. */
export function lockReason(state: Unlocks, id: string): string | undefined {
  const item = researchItem(id);
  if (!item || isUnlocked(state, id)) return undefined;
  if (rulesOf(state).isLimited || item.research === 'start') return NOT_HERE;
  const missing = item.research.after.filter((before) => !isUnlocked(state, before));
  const names = missing.map((before) => researchItem(before)?.name ?? before);
  return names.length > 0
    ? `Research ${names.join(' and ')} first, then this.`
    : 'Choose this in Research to unlock it.';
}

/** The plain pieces come with the Coaster itself. */
export const pieceId = ({ kind }: Pick<TrackPiece, 'kind'>): string => kind;

/** Says why something cannot be built yet, or undefined if it can. */
export function buildLock(state: Unlocks, item: Buildable): string | undefined {
  if (item.kind === 'new-coaster') return lockReason(state, item.style);
  if (item.kind !== 'saved-blueprint') return lockReason(state, item.definition);
  // A Blueprint may have been saved in another park, where more had been unlocked.
  const { style, pieces } = item.design;
  const locked = [style, ...pieces.map(pieceId)].find((id) => !isUnlocked(state, id));
  if (locked === undefined) return undefined;
  return `It needs ${researchItem(locked)?.name ?? locked}. ${lockReason(state, locked)}`;
}

export function chooseResearch(state: ParkState, id: string | null): string | undefined {
  if (id !== null && !isWithinReach(state, id)) return 'That cannot be researched yet.';
  state.research.current = id;
  return undefined;
}

export function setBudget(state: ParkState, budget: number): string | undefined {
  if (!Number.isInteger(budget) || budget < 0 || budget > HIGHEST_BUDGET) {
    return 'Choose a smaller budget.';
  }
  state.research.budget = budget;
  return undefined;
}

/** Spends one day's share of the budget. Research waits while there is no money for it. */
export function stepResearch(state: ParkState, daysInMonth: number): void {
  const { research } = state;
  const item = research.current === null ? undefined : researchItem(research.current);
  if (!item || item.research === 'start' || state.failed || !rulesOf(state).hasResearch) return;
  const share = Math.round(research.budget / daysInMonth);
  const spent = research.spent[item.id] ?? 0;
  const today = Math.min(share, item.research.cost - spent);
  if (today <= 0 || (state.money < today && !state.unlimitedMoney)) return;
  post(state, 'research', -today);
  if (spent + today < item.research.cost) {
    research.spent[item.id] = spent + today;
    return;
  }
  Reflect.deleteProperty(research.spent, item.id);
  research.done = [...research.done, item.id];
  research.current = null;
  tell(state, 'good', `${item.name} is unlocked. Choose what to research next.`);
}

/** Months until an item is finished at this budget. Infinity if nothing is being spent. */
export function monthsToFinish({ budget, spent }: ResearchState, item: ResearchItem): number {
  if (item.research === 'start') return 0;
  return (item.research.cost - (spent[item.id] ?? 0)) / budget;
}

/** Finds everything in a tree that no amount of research could ever unlock. */
export function outOfReach(tree: readonly ResearchItem[]): string[] {
  const reached = new Set(tree.filter(({ research }) => research === 'start').map(({ id }) => id));
  for (let size = -1; size !== reached.size;) {
    size = reached.size;
    for (const { id, research } of tree) {
      if (research !== 'start' && research.after.every((before) => reached.has(before))) {
        reached.add(id);
      }
    }
  }
  return tree.filter(({ id }) => !reached.has(id)).map(({ id }) => id);
}
