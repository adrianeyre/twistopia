import { create } from 'zustand';

/** How the downloads of models are getting on, for the Player to see. */
interface LoadingState {
  /** How many have been asked for since nothing was last being loaded. */
  readonly wanted: number;
  /** How many of those have come, or have failed. */
  readonly done: number;
}

export const useLoading = create<LoadingState>()(() => ({ wanted: 0, done: 0 }));

export const beginLoading = (): void =>
  useLoading.setState(({ wanted, done }) =>
    // Once everything has come, the next model starts a new count.
    wanted === done ? { wanted: 1, done: 0 } : { wanted: wanted + 1 },
  );

export const endLoading = (): void => useLoading.setState(({ done }) => ({ done: done + 1 }));
