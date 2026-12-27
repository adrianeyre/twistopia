import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/** What the Player has done over all their parks. It stays when a park is deleted. */
interface ProgressState {
  /** The fewest in-game months that each finished scenario has taken, by its ID. */
  readonly finished: Readonly<Record<string, number>>;
  finish(scenario: string, months: number): void;
}

export const useProgress = create<ProgressState>()(
  persist(
    (set) => ({
      finished: {},
      finish: (scenario, months) =>
        set(({ finished }) => ({
          finished: { ...finished, [scenario]: Math.min(months, finished[scenario] ?? Infinity) },
        })),
    }),
    {
      name: 'twistopia-progress',
      version: 1,
      partialize: ({ finished }) => ({ finished }),
      // Ignore anything unexpected in the browser's storage.
      merge: (stored, current) => {
        const { finished } = (stored ?? {}) as Record<string, unknown>;
        const entries = Object.entries(typeof finished === 'object' && finished ? finished : {});
        return {
          ...current,
          finished: Object.fromEntries(
            entries.filter((entry): entry is [string, number] => Number.isFinite(entry[1])),
          ),
        };
      },
    },
  ),
);
