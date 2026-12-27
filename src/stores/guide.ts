import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { isAttraction } from '../simulation/building/objects.ts';
import type { LayoutSnapshot, Snapshot } from '../simulation/snapshot.ts';
import type { ViewMode } from './game.ts';

/** The guided start. Each step ends when the Player has done it, and never by pressing Next. */

export const GUIDE_STEPS = [
  'path',
  'ride',
  'join',
  'open-ride',
  'open-park',
  'stall',
  'explore',
  'queue',
  'enjoy',
] as const;
export type GuideStep = (typeof GUIDE_STEPS)[number];

/** What was in the park when the guide began, so that only new things count. */
interface Before {
  readonly paths: number;
  readonly objects: ReadonlySet<number>;
}

export interface GuideFacts {
  readonly layout: Pick<LayoutSnapshot, 'paths' | 'objects' | 'warnings'>;
  readonly live: Pick<Snapshot, 'open' | 'avatar'>;
  readonly view: ViewMode;
}

const pathsIn = ({ paths }: GuideFacts['layout']) =>
  Object.values(paths).filter(({ kind }) => kind === 'path').length;

export const startOf = ({ layout }: Pick<GuideFacts, 'layout'>): Before => ({
  paths: pathsIn(layout),
  objects: new Set(layout.objects.map(({ id }) => id)),
});

/** A path this much longer than before is a real one, and not a slip of the mouse. */
const NEW_PATHS = 3;

export function isDone(
  step: GuideStep,
  before: Before,
  { layout, live, view }: GuideFacts,
): boolean {
  const added = layout.objects.filter(({ id }) => !before.objects.has(id));
  const rides = added.filter(isAttraction);
  const isJoined = ({ id }: { readonly id: number }) => (layout.warnings[id] ?? []).length === 0;
  switch (step) {
    case 'path':
      return pathsIn(layout) >= before.paths + NEW_PATHS;
    case 'ride':
      return rides.length > 0;
    case 'join':
      return rides.some(isJoined);
    case 'open-ride':
      return rides.some((ride) => ride.open && isJoined(ride));
    case 'open-park':
      return live.open;
    case 'stall':
      return added.some((object) => object.kind === 'stall' && isJoined(object));
    case 'explore':
      return view === 'explore';
    case 'queue':
      return live.avatar.status !== 'walking';
    case 'enjoy':
      return live.avatar.status === 'riding';
  }
}

interface GuideState {
  /** Undefined while the guide is not being shown. One past the last step says well done. */
  readonly at: number | undefined;
  readonly before: Before | undefined;
  /** True once a Player has finished or skipped it, so that it is not offered again. */
  readonly isKnown: boolean;
  /** Waits for a park to open, and then begins. */
  begin(): void;
  /** Goes past every step that has been done. */
  look(facts: GuideFacts): void;
  stop(): void;
}

export const useGuide = create<GuideState>()(
  persist(
    (set, get) => ({
      at: undefined,
      before: undefined,
      isKnown: false,
      begin: () => set({ at: 0, before: undefined }),
      look: (facts) => {
        const { at, before = startOf(facts) } = get();
        if (at === undefined) return;
        let next = at;
        for (
          let step = GUIDE_STEPS[next];
          step && isDone(step, before, facts);
          step = GUIDE_STEPS[next]
        ) {
          next++;
        }
        if (next !== at || get().before === undefined) set({ at: next, before });
        if (next === GUIDE_STEPS.length && !get().isKnown) set({ isKnown: true });
      },
      stop: () => set({ at: undefined, before: undefined, isKnown: true }),
    }),
    {
      name: 'twistopia-guide',
      version: 1,
      partialize: ({ isKnown }) => ({ isKnown }),
      // Ignore anything unexpected in the browser's storage.
      merge: (stored, current) => ({
        ...current,
        isKnown: (stored as { isKnown?: unknown } | undefined)?.isKnown === true,
      }),
    },
  ),
);
