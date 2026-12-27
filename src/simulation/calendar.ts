export const STEPS_PER_SECOND = 60;
export const STEP_SECONDS = 1 / STEPS_PER_SECOND;

/** The length of an in-game month at normal speed. This is the only place that sets it. */
export const SECONDS_PER_MONTH = 300;
export const STEPS_PER_MONTH = SECONDS_PER_MONTH * STEPS_PER_SECOND;

const MONTHS = [
  { name: 'January', days: 31 },
  { name: 'February', days: 28 },
  { name: 'March', days: 31 },
  { name: 'April', days: 30 },
  { name: 'May', days: 31 },
  { name: 'June', days: 30 },
  { name: 'July', days: 31 },
  { name: 'August', days: 31 },
  { name: 'September', days: 30 },
  { name: 'October', days: 31 },
  { name: 'November', days: 30 },
  { name: 'December', days: 31 },
] as const;
/** Parks open in the spring. */
const FIRST_MONTH = 2;

export interface ParkDate {
  /** Counts from 1. */
  readonly day: number;
  readonly month: string;
  /** Counts from 1. */
  readonly year: number;
}

/** Whole months since the park began. */
export const monthNumber = (step: number): number => Math.floor(step / STEPS_PER_MONTH);

const monthOf = (month: number) =>
  MONTHS[(month + FIRST_MONTH) % MONTHS.length] as (typeof MONTHS)[number];

/** Every month lasts as long as any other, so days are slightly longer in short months. */
export function dateAt(step: number): ParkDate {
  const month = monthNumber(step);
  const { name, days } = monthOf(month);
  const share = (step % STEPS_PER_MONTH) / STEPS_PER_MONTH;
  return {
    day: Math.floor(share * days) + 1,
    month: name,
    year: Math.floor((month + FIRST_MONTH) / MONTHS.length) + 1,
  };
}

export function monthName(month: number): string {
  const { month: name, year } = dateAt(month * STEPS_PER_MONTH);
  return `${name}, year ${year}`;
}

export const formatDate = ({ day, month, year }: ParkDate): string =>
  `${day} ${month}, year ${year}`;

export const daysInMonth = (step: number): number => monthOf(monthNumber(step)).days;

/** Steps in a day of average length. */
export const STEPS_PER_DAY = STEPS_PER_MONTH / 30;

/** True on the first step of each day. */
export function isNewDay(step: number): boolean {
  return step > 0 && dateAt(step).day !== dateAt(step - 1).day;
}

/** How many fixed steps run in the time of one. The steps themselves never change (ADR 0003). */
export const SPEEDS = { paused: 0, normal: 1, fast: 3, 'very fast': 8 } as const;
export type Speed = keyof typeof SPEEDS;
