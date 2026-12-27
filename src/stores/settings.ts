import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { canBind, canBindButton, isAction, PAD_ACTIONS } from '../input/actions.ts';
import type { ButtonChanges, KeyChanges } from '../input/actions.ts';

export const GRAPHICS = ['low', 'medium', 'high'] as const;
export type Graphics = (typeof GRAPHICS)[number];

/** Sizes of text, as a percentage of the browser's own. */
export const TEXT_SIZES = [100, 125, 150, 200] as const;
export type TextSize = (typeof TEXT_SIZES)[number];

/** `system` follows the device, and changes with it. */
export const APPEARANCES = ['system', 'light', 'dark'] as const;
export type Appearance = (typeof APPEARANCES)[number];

/** The colours that buttons and highlights can have. `styles.css` gives each one its shades. */
export const ACCENTS = ['teal', 'blue', 'purple', 'pink', 'orange', 'green'] as const;
export type Accent = (typeof ACCENTS)[number];

/** What the Player can choose. `undefined` means that there is no choice yet. */
export interface Choices {
  readonly appearance: Appearance;
  readonly accent: Accent;
  readonly reducedShake: boolean | undefined;
  readonly reducedMotion: boolean | undefined;
  readonly textSize: TextSize;
  readonly graphics: Graphics | undefined;
  /** Volumes run from 0 to 1. */
  readonly masterVolume: number;
  readonly musicVolume: number;
  readonly effectsVolume: number;
  readonly subtitles: boolean;
  readonly remindToExport: boolean;
  /** Takes pictures of the Avatar during a Ride. */
  readonly ridePictures: boolean;
  /** Mini-games without a clock, and with slower targets. */
  readonly gentleGames: boolean;
  readonly invertLook: boolean;
  /** How far a stick must move before it counts, from 0 to 1. */
  readonly stickDeadZone: number;
  readonly keys: KeyChanges;
  readonly buttons: ButtonChanges;
}

interface SettingsState extends Choices {
  /** `undefined` choices about motion follow this. */
  readonly deviceReducesMotion: boolean;
  change(choices: Partial<Choices>): void;
  setReducedShake(value: boolean): void;
  setReducedMotion(value: boolean): void;
  setDeviceReducesMotion(value: boolean): void;
}

export const DEFAULT_CHOICES: Choices = {
  appearance: 'system',
  accent: 'teal',
  reducedShake: undefined,
  reducedMotion: undefined,
  textSize: 100,
  graphics: undefined,
  masterVolume: 0.8,
  musicVolume: 0.5,
  effectsVolume: 0.8,
  subtitles: true,
  remindToExport: true,
  ridePictures: true,
  gentleGames: false,
  invertLook: false,
  stickDeadZone: 0.15,
  keys: {},
  buttons: {},
};
export const DEAD_ZONES = { least: 0.05, most: 0.5 } as const;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Anything unexpected in the browser's storage is ignored. */
export function readChoices(stored: unknown): Choices {
  const from = isObject(stored) ? stored : {};
  const flag = <Other>(name: keyof Choices, other: Other) => {
    const value = from[name];
    return typeof value === 'boolean' ? value : other;
  };
  const amount = (name: keyof Choices, other: number, least = 0, most = 1) => {
    const value = from[name];
    return typeof value === 'number' && value >= least && value <= most ? value : other;
  };
  const entries = (name: 'keys' | 'buttons') =>
    Object.entries(isObject(from[name]) ? from[name] : {});
  return {
    appearance: APPEARANCES.find((each) => each === from.appearance) ?? DEFAULT_CHOICES.appearance,
    accent: ACCENTS.find((each) => each === from.accent) ?? DEFAULT_CHOICES.accent,
    reducedShake: flag('reducedShake', undefined),
    reducedMotion: flag('reducedMotion', undefined),
    textSize: TEXT_SIZES.find((each) => each === from.textSize) ?? DEFAULT_CHOICES.textSize,
    graphics: GRAPHICS.find((each) => each === from.graphics),
    masterVolume: amount('masterVolume', DEFAULT_CHOICES.masterVolume),
    musicVolume: amount('musicVolume', DEFAULT_CHOICES.musicVolume),
    effectsVolume: amount('effectsVolume', DEFAULT_CHOICES.effectsVolume),
    subtitles: flag('subtitles', DEFAULT_CHOICES.subtitles),
    remindToExport: flag('remindToExport', DEFAULT_CHOICES.remindToExport),
    ridePictures: flag('ridePictures', DEFAULT_CHOICES.ridePictures),
    gentleGames: flag('gentleGames', DEFAULT_CHOICES.gentleGames),
    invertLook: flag('invertLook', DEFAULT_CHOICES.invertLook),
    stickDeadZone: amount(
      'stickDeadZone',
      DEFAULT_CHOICES.stickDeadZone,
      DEAD_ZONES.least,
      DEAD_ZONES.most,
    ),
    keys: Object.fromEntries(
      entries('keys').filter(
        ([action, code]) => isAction(action) && typeof code === 'string' && canBind(code),
      ),
    ),
    buttons: Object.fromEntries(
      entries('buttons').filter(
        ([action, button]) =>
          isAction(action) &&
          PAD_ACTIONS.includes(action) &&
          typeof button === 'number' &&
          canBindButton(button),
      ),
    ),
  };
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_CHOICES,
      deviceReducesMotion: false,
      change: (choices) => set(choices),
      setReducedShake: (reducedShake) => set({ reducedShake }),
      setReducedMotion: (reducedMotion) => set({ reducedMotion }),
      setDeviceReducesMotion: (deviceReducesMotion) => set({ deviceReducesMotion }),
    }),
    {
      name: 'twistopia-settings',
      version: 1,
      // Only the Player's choices are kept, and not what the device says.
      partialize: (state) => {
        const names = Object.keys(DEFAULT_CHOICES) as (keyof Choices)[];
        return Object.fromEntries(names.map((name) => [name, state[name]]));
      },
      merge: (stored, current) => ({ ...current, ...readChoices(stored) }),
    },
  ),
);

/** The options in force: the Player's own choice, or else the device's preference. */
export const isShakeReduced = (state: SettingsState): boolean =>
  state.reducedShake ?? state.deviceReducesMotion;
export const isMotionReduced = (state: SettingsState): boolean =>
  state.reducedMotion ?? state.deviceReducesMotion;

/** Keeps the store in step with the device's setting. Returns a function that stops. */
export function followDeviceMotion(): () => void {
  const query = window.matchMedia('(prefers-reduced-motion: reduce)');
  const update = () => useSettings.getState().setDeviceReducesMotion(query.matches);
  update();
  query.addEventListener('change', update);
  return () => query.removeEventListener('change', update);
}

/** Keeps the colours of the page in step with the settings. Returns a function that stops. */
export function followAppearance(): () => void {
  const query = window.matchMedia('(prefers-color-scheme: dark)');
  const update = () => {
    const { appearance, accent } = useSettings.getState();
    const isDark = appearance === 'system' ? query.matches : appearance === 'dark';
    const { dataset } = document.documentElement;
    dataset['theme'] = isDark ? 'dark' : 'light';
    dataset['accent'] = accent;
  };
  update();
  query.addEventListener('change', update);
  const stop = useSettings.subscribe(update);
  return () => {
    query.removeEventListener('change', update);
    stop();
  };
}

/** Keeps the size of all text in step with the setting. Returns a function that stops. */
export function followTextSize(): () => void {
  const update = ({ textSize }: Choices) => {
    const page = document.documentElement;
    page.style.fontSize = textSize === 100 ? '' : `${textSize}%`;
    page.dataset['text'] = textSize >= 150 ? 'large' : 'usual';
  };
  update(useSettings.getState());
  return useSettings.subscribe(update);
}
