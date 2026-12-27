import type { SeatPose } from '../../simulation/rides/engine.ts';
import { basisOf } from './people.ts';
import type { Person } from './people.ts';

/** Somebody on a Ride, in the pose that it puts them in. */
export function seated(id: number, pose: SeatPose): Person {
  const { position, forward, up, stance, walked, seated } = pose;
  // About half of all riders throw their arms up on the way down.
  const isBold = id % 2 === 1;
  const thrill =
    isBold && stance === 'sit' ? Math.max(-forward.y * 2.6 - 0.6, (0.75 - up.y) * 3) : 0;
  return {
    id,
    position,
    heading: Math.atan2(-forward.x, -forward.z),
    basis: basisOf(pose),
    stance,
    walked,
    seated,
    thrill: Math.min(1, Math.max(0, thrill)),
  };
}
