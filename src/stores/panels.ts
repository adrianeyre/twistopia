import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/** The groups of buttons that the Player can move and hide while playing. */
export const PANELS = {
  park: 'Park and gate',
  clock: 'Date and speed',
  figures: 'Visitors, money and weather',
  views: 'Views and settings',
  goals: 'Goals',
  manage: 'Run the park',
  camera: 'Camera',
  build: 'Building tools',
  explore: 'Exploring',
} as const;
export type PanelName = keyof typeof PANELS;
export const PANEL_NAMES = Object.keys(PANELS) as PanelName[];

/**
 * How far across and down the window a panel is, from 0 to 1. At 1 it touches the far edge, so a
 * panel is always inside the window, however large either of them is.
 */
export interface PanelPlace {
  readonly x: number;
  readonly y: number;
}
type Places = Readonly<Partial<Record<PanelName, PanelPlace>>>;

interface PanelChoices {
  readonly hidden: readonly PanelName[];
  /** Any that is left out is in its usual place. */
  readonly places: Places;
}

interface PanelsState extends PanelChoices {
  setHidden(name: PanelName, isHidden: boolean): void;
  /** Puts a panel somewhere, or back in its usual place. */
  move(name: PanelName, place: PanelPlace | undefined): void;
  /** Shows every panel, in its usual place. */
  reset(): void;
}

const within = (share: number) => Math.min(1, Math.max(0, share));
const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Anything unexpected in the browser's storage is ignored. */
export function readPanels(stored: unknown): PanelChoices {
  const { hidden, places } = isObject(stored) ? stored : {};
  const isAmount = (value: unknown): value is number =>
    typeof value === 'number' && Number.isFinite(value);
  return {
    hidden: PANEL_NAMES.filter((name) => Array.isArray(hidden) && hidden.includes(name)),
    places: Object.fromEntries(
      PANEL_NAMES.flatMap((name) => {
        const place = isObject(places) ? places[name] : undefined;
        return isObject(place) && isAmount(place['x']) && isAmount(place['y'])
          ? [[name, { x: within(place['x']), y: within(place['y']) }]]
          : [];
      }),
    ),
  };
}

export const usePanels = create<PanelsState>()(
  persist(
    (set) => ({
      hidden: [],
      places: {},
      setHidden: (name, isHidden) =>
        set(({ hidden }) => ({
          hidden: [...hidden.filter((other) => other !== name), ...(isHidden ? [name] : [])],
        })),
      move: (name, place) =>
        set(({ places }) => {
          const { [name]: before, ...others } = places;
          if (!place) return before ? { places: others } : {};
          return { places: { ...others, [name]: { x: within(place.x), y: within(place.y) } } };
        }),
      reset: () => set({ hidden: [], places: {} }),
    }),
    {
      name: 'twistopia-panels',
      version: 1,
      partialize: ({ hidden, places }) => ({ hidden, places }),
      merge: (stored, current) => ({ ...current, ...readPanels(stored) }),
    },
  ),
);
