import { afterEach, describe, expect, it } from 'vitest';
import { BLUEPRINTS, RIDES, addRideForTest, rideDefinition } from '../content/catalogue.ts';
import type { RideDefinition } from '../content/schema.ts';
import { placeAndRide, rideSubject, subjects } from './place-and-ride.ts';

/** `pnpm run test:rides` does the same in a real browser. */
describe('place and ride', () => {
  const all = subjects();

  it('finds every Ride and Blueprint by itself', () => {
    expect(all).toHaveLength(RIDES.length + BLUEPRINTS.length);
    expect(all.length).toBeGreaterThanOrEqual(4);
  });

  it.each(all.map((subject) => [subject.name, subject] as const))('%s', (_, subject) => {
    placeAndRide(subject);
  });
});

describe('a broken definition', () => {
  let forget: (() => void) | undefined;
  afterEach(() => forget?.());

  const breakRide = (changes: Partial<RideDefinition>) => {
    const broken = {
      ...rideDefinition('gallopers'),
      id: 'broken-ride',
      name: 'Broken Ride',
      ...changes,
    } as RideDefinition;
    forget = addRideForTest(broken);
    return () => placeAndRide(rideSubject(broken));
  };

  it('fails, naming the Ride and the step', () => {
    expect(breakRide({ size: { width: 70, depth: 5 } })).toThrow(
      'Broken Ride: place: place was refused: That is outside the park.',
    );
  });

  it('fails if it never finishes a cycle', () => {
    expect(breakRide({ duration: 1e6 })).toThrow('Broken Ride: carry Visitors: it never happened');
  });

  it('fails if nobody can get in', () => {
    expect(breakRide({ entrance: { x: 2, z: 2 } })).toThrow(/Broken Ride: connect/);
  });
});
