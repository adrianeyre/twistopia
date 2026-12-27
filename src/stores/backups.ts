import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const DAYS_BETWEEN = 3;
const DAY = 24 * 60 * 60 * 1000;

/** When the Player last exported a park, or last put it off. */
interface BackupState {
  /** Milliseconds since 1970, or undefined before the first visit has been noted. */
  readonly since: number | undefined;
  /** Starts to count on the first visit. */
  begin(): void;
  /** Starts to count again. */
  remember(): void;
  /** True once it has been a while, if there is a park with something new in it. */
  isDue(savedAt: number): boolean;
}

export const useBackups = create<BackupState>()(
  persist(
    (set, get) => ({
      since: undefined,
      begin: () => {
        if (get().since === undefined) get().remember();
      },
      remember: () => set({ since: Date.now() }),
      isDue: (savedAt) => {
        const { since } = get();
        return since !== undefined && savedAt > since && Date.now() - since > DAYS_BETWEEN * DAY;
      },
    }),
    {
      name: 'twistopia-backups',
      version: 1,
      partialize: ({ since }) => ({ since }),
      // Ignore anything unexpected in the browser's storage.
      merge: (stored, current) => {
        const { since } = (stored ?? {}) as Record<string, unknown>;
        return { ...current, since: typeof since === 'number' ? since : undefined };
      },
    },
  ),
);
