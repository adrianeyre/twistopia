import { describe, expect, it } from 'vitest';
import { RIDES } from '../simulation/content/catalogue.ts';
import type { DefinitionFor } from '../simulation/content/schema.ts';
import { motionOf } from '../simulation/rides/engines.ts';
import { programmeOf } from '../simulation/rides/show.ts';
import { distance, dot } from '../simulation/vector.ts';
import { rideCamera } from './ride-camera.ts';

type Show = DefinitionFor<'show'>;
const SHOWS = RIDES.filter((ride): ride is Show => ride.engine === 'show');
const AHEAD = { yaw: 0, pitch: 0 };
const STEADY = { reducedMotion: false, reducedShake: false };
const degrees = (radians: number) => (radians * 180) / Math.PI;

describe.each(SHOWS.map((ride) => [ride.name, ride] as const))('%s', (_, ride) => {
  const motion = motionOf(ride);
  const { seconds } = programmeOf(ride);
  const seats = Array.from({ length: motion.seats }, (_, seat) => seat);

  it('takes everybody to a seat and out again without a jump in what they see', () => {
    const viewOf = (seat: number, time: number) => {
      const pose = motion.seatPose(seat, time);
      const view = rideCamera('first-person', pose, AHEAD, 0, time, STEADY, []);
      return { ...pose, eyes: view.position };
    };
    let before = seats.map((seat) => viewOf(seat, 0));
    for (let time = 1 / 30; time <= seconds; time += 1 / 30) {
      const now = seats.map((seat) => viewOf(seat, time));
      now.forEach((pose, seat) => {
        // Eyes are what must not jump: a pose is measured from the feet, and then from the seat.
        expect(distance(pose.eyes, before[seat]?.eyes ?? pose.eyes)).toBeLessThan(0.12);
        // Nobody spins round in an instant.
        expect(dot(pose.forward, before[seat]?.forward ?? pose.forward)).toBeGreaterThan(0.85);
      });
      before = now;
    }
  });
});

describe('a seat below a stage', () => {
  it('has its view tilted up to the show, and level again for the walk out', () => {
    const theatre = SHOWS.find(({ id }) => id === 'puppet-theatre') as Show;
    const motion = motionOf(theatre);
    const pitchAt = (time: number) => {
      const pose = motion.seatPose(2, time);
      const { rotation } = rideCamera('first-person', pose, AHEAD, 0, time, STEADY, []);
      return degrees(2 * Math.asin(rotation.x));
    };
    const { begins, seconds } = programmeOf(theatre);
    expect(pitchAt(begins + 20)).toBeCloseTo(theatre.motion.rows[0]?.gaze ?? NaN, 1);
    expect(pitchAt(seconds)).toBeCloseTo(0, 5);
  });
});

describe('the platform of a simulator', () => {
  const flight = SHOWS.find(({ id }) => id === 'flight-over-peaks') as Show;
  const motion = motionOf(flight);
  const { begins, ends } = programmeOf(flight);
  const times = Array.from({ length: 400 }, (_, step) => begins + (step / 400) * (ends - begins));

  it('leaves the view steady for a Player who has asked for less motion', () => {
    const angleOf = (reducedMotion: boolean) => {
      const views = times.map((time) =>
        rideCamera(
          'first-person',
          motion.seatPose(3, time),
          AHEAD,
          0,
          time,
          { reducedMotion, reducedShake: false },
          [],
        ),
      );
      const [first] = views;
      return Math.max(
        ...views.map(({ rotation }) => degrees(first?.rotation.angleTo(rotation) ?? 0)),
      );
    };
    expect(angleOf(false)).toBeGreaterThan(6);
    expect(angleOf(true)).toBeLessThan(0.5);
  });
});
