export interface Stick {
  readonly x: number;
  readonly y: number;
}
export const CENTRED: Stick = { x: 0, y: 0 };

/** Ignores small movements round the middle, and spreads what is left over the whole range. */
export function withDeadZone(x: number, y: number, deadZone: number): Stick {
  const size = Math.hypot(x, y);
  if (!(size > deadZone)) return CENTRED;
  const share = Math.min(1, (size - deadZone) / (1 - deadZone));
  return { x: (x / size) * share, y: (y / size) * share };
}
