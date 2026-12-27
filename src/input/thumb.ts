import { CENTRED } from './sticks.ts';
import type { Stick } from './sticks.ts';

/** Where the stick on the screen is, for Players who use touch. The drawing loop reads this. */
export const thumb: { walk: Stick; /** 1 goes up and -1 goes down, in photo mode. */ up: number } =
  { walk: CENTRED, up: 0 };

export function letThumbGo(): void {
  thumb.walk = CENTRED;
  thumb.up = 0;
}
