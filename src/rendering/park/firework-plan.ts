/**
 * When each firework goes up. Guidelines for photosensitive epilepsy allow no more than three
 * flashes in any one second (WCAG 2.3.1), so every display in the park shares this one plan, which
 * never lets two open close together. Each one also brightens and fades slowly. The plan runs on the
 * real clock, so that the park's speed changes how long a display lasts, but never how fast it is.
 */

export const FLASHING = {
  /** Seconds from one firework opening to the next. This allows two in a second at most. */
  apart: 0.55,
  /** The same for a Player who asked for less motion. */
  apartGently: 1.8,
  /** The most that the time between them varies, which only ever makes them rarer. */
  spread: 0.5,
  /** Seconds that one takes to reach full brightness. */
  opens: 0.3,
  opensGently: 1.2,
} as const;

/** Seconds that a rocket climbs before it opens, and that the sparks last. */
export const CLIMB = 1.5;
export const LASTS = 3;
/** A long frame, as when a tab comes back, must not fire a whole salvo at once. */
const LONGEST_FRAME = 0.1;
export const MOST_AT_ONCE = 8;

export interface Firework {
  /** Seconds since it opened. Below 0 while its rocket climbs. */
  readonly age: number;
  /** Which battery it came from. */
  readonly battery: number;
  /** Counts up, so that each one can look different. */
  readonly number: number;
  readonly isGentle: boolean;
}

/** The same rough number for the same firework every time, from 0 to 1. */
export const chanceOf = (number: number, salt: number): number => {
  const value = Math.sin(number * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
};

export class FireworkPlan {
  #fireworks: Firework[] = [];
  #count = 0;
  /** Seconds until another may be sent up. */
  #wait = 0;

  /** Moves on by one frame. With no batteries, those in the air finish and no more go up. */
  advance(frameSeconds: number, batteries: number, isGentle: boolean): readonly Firework[] {
    const seconds = Math.min(LONGEST_FRAME, frameSeconds);
    this.#wait = Math.max(0, this.#wait - seconds);
    this.#fireworks = this.#fireworks
      .map((each) => ({ ...each, age: each.age + seconds }))
      .filter(({ age }) => age < LASTS);
    if (batteries > 0 && this.#wait === 0 && this.#fireworks.length < MOST_AT_ONCE) {
      const number = ++this.#count;
      const battery = Math.floor(chanceOf(number, 1) * batteries);
      // Every rocket climbs for the same time, so they open as far apart as they were sent up.
      this.#fireworks.push({ age: -CLIMB, battery, number, isGentle });
      const { apart, apartGently, spread } = FLASHING;
      this.#wait = (isGentle ? apartGently : apart) + chanceOf(number, 2) * spread;
    }
    return this.#fireworks;
  }
}

/** How bright a firework is at this age, from 0 to 1. It only ever goes up once and down once. */
export function brightnessAt({ age, isGentle }: Pick<Firework, 'age' | 'isGentle'>): number {
  if (age <= 0 || age >= LASTS) return 0;
  const smooth = (share: number) => {
    const t = Math.min(1, Math.max(0, share));
    return t * t * (3 - 2 * t);
  };
  const opens = isGentle ? FLASHING.opensGently : FLASHING.opens;
  return smooth(age / opens) * (1 - smooth((age - opens) / (LASTS - opens)));
}
