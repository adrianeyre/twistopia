import { describe, it } from 'vitest';
import { placeAndRide, subjects } from './place-and-ride.ts';

/** How many files share the Rides and Blueprints, so that they can be tested side by side. */
export const PLACE_AND_RIDE_PARTS = 8;

/** Tests one share of them. Parts count from 1. */
export function testPart(part: number): void {
  const mine = subjects().filter((_, index) => index % PLACE_AND_RIDE_PARTS === part - 1);
  describe(`place and ride, part ${part}`, () => {
    it.each(mine.map((subject) => [subject.name, subject] as const))('%s', (_, subject) => {
      placeAndRide(subject);
    });
  });
}
