import { describe, expect, it } from 'vitest';
import { STEPS_PER_MONTH, dateAt } from './calendar.ts';
import { eventAt } from './seasons.ts';
import { newPark, send } from './testing/parks.ts';

describe('seasonal events', () => {
  const months = Array.from({ length: 12 }, (_, month) => month * STEPS_PER_MONTH);

  it('come in their own months when they follow the calendar', () => {
    const found = Object.fromEntries(
      months.map((step) => [dateAt(step).month, eventAt(step, 'calendar')]),
    );
    expect(found['October']).toBe('halloween');
    expect(found['December']).toBe('christmas');
    expect(Object.values(found).filter(Boolean)).toHaveLength(2);
  });

  it('can be turned off, or held all year', () => {
    for (const step of months) {
      expect(eventAt(step, 'off')).toBeUndefined();
      expect(eventAt(step, 'christmas')).toBe('christmas');
      expect(eventAt(step, 'halloween')).toBe('halloween');
    }
  });

  it('follow the Player’s choice, and refuse anything else', () => {
    const state = newPark();
    expect(state.event).toBe('calendar');
    send(state, { type: 'setEvent', event: 'off' });
    expect(state.event).toBe('off');
    expect(() => send(state, { type: 'setEvent', event: 'easter' as 'off' })).toThrow();
  });
});
