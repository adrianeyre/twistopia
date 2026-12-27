import { create } from 'zustand';

/** Important sounds, in words. */
interface CaptionState {
  readonly text: string | undefined;
  /** Tells the same words apart when they come again. */
  readonly number: number;
  show(text: string): void;
  clear(): void;
}

export const useCaptions = create<CaptionState>()((set) => ({
  text: undefined,
  number: 0,
  show: (text) => set(({ number }) => ({ text, number: number + 1 })),
  clear: () => set({ text: undefined }),
}));
