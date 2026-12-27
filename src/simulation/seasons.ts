import { dateAt } from './calendar.ts';

/** Makeovers for the whole park at Halloween and Christmas. */

export const EVENTS = ['halloween', 'christmas'] as const;
export type SeasonalEvent = (typeof EVENTS)[number];
/** `calendar` holds each event in its own month. The others hold one all year, or none at all. */
export const EVENT_CHOICES = ['calendar', 'off', ...EVENTS] as const;
export type EventChoice = (typeof EVENT_CHOICES)[number];

export const EVENT_NAMES: Readonly<Record<SeasonalEvent, string>> = {
  halloween: 'Halloween',
  christmas: 'Christmas',
};
const MONTHS: Readonly<Record<string, SeasonalEvent>> = {
  October: 'halloween',
  December: 'christmas',
};

/** How many more Visitors come while an event is on, where 1 is no more than usual. */
export const EVENT_CROWD = 1.12;

/** The event that is on, or undefined if the park looks as it usually does. */
export function eventAt(step: number, choice: EventChoice): SeasonalEvent | undefined {
  if (choice === 'off') return undefined;
  return choice === 'calendar' ? MONTHS[dateAt(step).month] : choice;
}
