import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { GAME_NAMES } from '../games/games.ts';
import type { GameName } from '../games/games.ts';

/** The best score in each mini-game. It is kept in this browser and never sent anywhere. */

type Scores = Readonly<Partial<Record<GameName, number>>>;
interface ScoresState {
  readonly best: Scores;
  /** Returns true if it is the best so far. */
  finish(game: GameName, score: number): boolean;
}

/** Anything unexpected in the browser's storage is ignored. */
export function readScores(stored: unknown): Scores {
  const from: unknown =
    typeof stored === 'object' && stored !== null && 'best' in stored ? stored.best : undefined;
  if (typeof from !== 'object' || from === null) return {};
  const values = from as Record<string, unknown>;
  return Object.fromEntries(
    GAME_NAMES.flatMap((name) => {
      const value = values[name];
      return typeof value === 'number' && Number.isInteger(value) && value > 0
        ? [[name, value]]
        : [];
    }),
  );
}

export const useScores = create<ScoresState>()(
  persist(
    (set, get) => ({
      best: {},
      finish: (game, score) => {
        if (score <= (get().best[game] ?? 0)) return false;
        set({ best: { ...get().best, [game]: score } });
        return true;
      },
    }),
    {
      name: 'twistopia-scores',
      version: 1,
      partialize: ({ best }) => ({ best }),
      merge: (stored, current) => ({ ...current, best: readScores(stored) }),
    },
  ),
);
