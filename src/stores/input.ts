import { create } from 'zustand';
import type { PadFamily } from '../input/actions.ts';

export type Device = 'keyboard' | 'gamepad' | 'touch';

/** What the Player is holding, so that prompts can name the right buttons. */
interface InputState {
  readonly device: Device;
  readonly family: PadFamily;
  readonly hasGamepad: boolean;
}

/** True on a phone or tablet that has no mouse, before anything has been touched. */
function startsWithTouch(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(hover: none) and (pointer: coarse)').matches
  );
}

export const useInput = create<InputState>()(() => ({
  device: startsWithTouch() ? 'touch' : 'keyboard',
  family: 'xbox',
  hasGamepad: false,
}));
