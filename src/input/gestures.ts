/** Turns fingers on the park into slides, pinches and twists. One finger or two; more are ignored. */

export interface Gesture {
  readonly fingers: number;
  /** Pixels that the middle of the fingers has moved. */
  readonly right: number;
  readonly down: number;
  /** How much further apart two fingers are than before, where 1 is no change. */
  readonly spread: number;
  /** Radians that two fingers have turned round each other. Positive is clockwise. */
  readonly twist: number;
}

interface Finger {
  readonly x: number;
  readonly y: number;
}

/** Closer together than this, two fingers say little about a pinch. */
const LEAST_APART = 24;

export class Gestures {
  readonly #fingers = new Map<number, Finger>();

  get count(): number {
    return this.#fingers.size;
  }

  press(id: number, x: number, y: number): void {
    if (this.#fingers.size < 2) this.#fingers.set(id, { x, y });
  }

  /** What one finger's new place means, or undefined if it is not one that counts. */
  move(id: number, x: number, y: number): Gesture | undefined {
    const from = this.#fingers.get(id);
    if (!from) return undefined;
    const other = [...this.#fingers].find(([key]) => key !== id)?.[1];
    this.#fingers.set(id, { x, y });
    if (!other) {
      return { fingers: 1, right: x - from.x, down: y - from.y, spread: 1, twist: 0 };
    }
    const apart = (to: Finger) => Math.max(LEAST_APART, Math.hypot(to.x - other.x, to.y - other.y));
    const angle = (to: Finger) => Math.atan2(to.y - other.y, to.x - other.x);
    const turned = angle({ x, y }) - angle(from);
    return {
      fingers: 2,
      // Two fingers share the movement of the middle between them.
      right: (x - from.x) / 2,
      down: (y - from.y) / 2,
      spread: apart({ x, y }) / apart(from),
      twist: Math.atan2(Math.sin(turned), Math.cos(turned)),
    };
  }

  /** Returns how many fingers are left. */
  lift(id: number): number {
    this.#fingers.delete(id);
    return this.#fingers.size;
  }

  clear(): void {
    this.#fingers.clear();
  }
}
