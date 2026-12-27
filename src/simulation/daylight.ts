import { STEPS_PER_MONTH } from './calendar.ts';

/**
 * The time of day. The sun goes round once a month, not once a day: a day lasts about ten seconds,
 * and light that changed that fast would be unpleasant and hard to play in.
 */
const SUNRISE = 6;
const SUNSET = 20;
/** Parks open in the morning. */
const FIRST_HOUR = 9;
/** Hours that dawn and dusk take. */
const TWILIGHT = 1.5;

/** The hour, from 0 up to 24. */
export const hourAt = (step: number): number => (FIRST_HOUR + (step / STEPS_PER_MONTH) * 24) % 24;

/** How dark it is, from 0 in the day to 1 at night. It changes smoothly at dawn and dusk. */
export function darknessAt(step: number): number {
  const hour = hourAt(step);
  const light = Math.min(hour - SUNRISE, SUNSET - hour) / TWILIGHT + 0.5;
  const t = Math.min(1, Math.max(0, light));
  return 1 - t * t * (3 - 2 * t);
}

/**
 * How far the sun is over the sky: 0 at sunrise, 0.5 at midday and 1 at sunset. At night it gives
 * the same for the moon.
 */
export function skyShareAt(step: number): {
  readonly body: 'sun' | 'moon';
  readonly share: number;
} {
  const hour = hourAt(step);
  if (hour >= SUNRISE && hour < SUNSET) {
    return { body: 'sun', share: (hour - SUNRISE) / (SUNSET - SUNRISE) };
  }
  return { body: 'moon', share: ((hour - SUNSET + 24) % 24) / (24 - SUNSET + SUNRISE) };
}

export function formatHour(step: number): string {
  const hour = hourAt(step);
  // Minutes in tens are easier to read while they race by.
  const minutes = Math.floor(((hour % 1) * 60) / 10) * 10;
  return `${String(Math.floor(hour)).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}
