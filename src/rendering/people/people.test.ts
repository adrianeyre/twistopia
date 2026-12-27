import { describe, expect, it } from 'vitest';
import type { SeatPose } from '../../simulation/rides/engine.ts';
import { basisOf } from './people.ts';

const riding = (stance: SeatPose['stance'], up: SeatPose['up']): SeatPose => ({
  position: { x: 0, y: 0, z: 0 },
  forward: { x: 0, y: 0, z: -1 },
  up,
  stance,
  walked: 0,
});
const UPRIGHT = { x: 0, y: 1, z: 0 };
const TIPPED = { x: 1, y: 0, z: 0 };

describe('how riders are turned', () => {
  it('leaves people on their feet upright, and tips those whose floor tips', () => {
    expect(basisOf(riding('walk', UPRIGHT))).toBeUndefined();
    expect(basisOf(riding('stand', UPRIGHT))).toBeUndefined();
    expect(basisOf(riding('stand', TIPPED))?.up).toEqual(TIPPED);
    expect(basisOf(riding('sit', UPRIGHT))?.up).toEqual(UPRIGHT);
  });
});
