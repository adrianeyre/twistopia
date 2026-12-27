import { Euler, Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import type { Vector } from '../../simulation/vector.ts';
import { actorPoses } from '../../simulation/rides/actors.ts';
import type { PartPose } from '../../simulation/rides/engine.ts';
import { GROUND, facing, move, partAt, seatAt, turn } from '../../simulation/rides/frame.ts';
import type { Frame } from '../../simulation/rides/frame.ts';

/** Puts a point of a part into the Ride, as the page does when it draws one. */
function draw({ position, yaw, pitch = 0, roll }: PartPose, point: Vector): Vector {
  const spin = new Quaternion().setFromEuler(new Euler(pitch, yaw, roll, 'YXZ'));
  const { x, y, z } = new Vector3().copy(point).applyQuaternion(spin);
  return { x: x + position.x, y: y + position.y, z: z + position.z };
}
const within = (frame: Frame, { x, y, z }: Vector) => move(frame, x, y, z).at;

const close = (a: Vector, b: Vector) => {
  expect(a.x).toBeCloseTo(b.x, 6);
  expect(a.y).toBeCloseTo(b.y, 6);
  expect(a.z).toBeCloseTo(b.z, 6);
};

describe('frames', () => {
  it('give the same place for a seat as for the part that it is fixed to', () => {
    const seat = { x: 0.4, y: -1.2, z: 0.3 };
    for (let step = 0; step < 60; step++) {
      let frame = turn(move(GROUND, 1, 5, -2), 'y', step * 0.37);
      frame = turn(move(frame, 0, 0, 3), 'z', step * 0.71);
      frame = turn(move(frame, 0, 1, 0), 'x', step * 0.53);
      close(draw(partAt('arm', frame), seat), within(frame, seat));
    }
  });

  it('still work for a part that points straight up or down', () => {
    for (const angle of [Math.PI / 2, -Math.PI / 2]) {
      const frame = turn(turn(turn(GROUND, 'y', 0.6), 'x', angle), 'z', 0.4);
      close(draw(partAt('arm', frame), { x: 1, y: 2, z: 3 }), within(frame, { x: 1, y: 2, z: 3 }));
    }
  });

  it('face the way they are told to', () => {
    const { forward, up } = seatAt(facing({ x: 0, y: 0, z: 0 }, { x: 3, y: 0, z: 0 }));
    close(forward, { x: 1, y: 0, z: 0 });
    close(up, { x: 0, y: 1, z: 0 });
  });
});

describe('animated parts', () => {
  const actorPose = (...of: Parameters<typeof actorPoses>) => actorPoses(...of)[0] as PartPose;

  const ghost = {
    part: 'ghost',
    keys: [
      { at: 0, x: 1, y: 0 },
      { at: 2, x: 1, y: 3, yaw: 90 },
      { at: 4, x: 5, y: 3, yaw: 90 },
    ],
  };

  it('go from key to key, then stay at the last one', () => {
    close(actorPose(ghost, -1).position, { x: 1, y: 0, z: 0 });
    close(actorPose(ghost, 1).position, { x: 1, y: 1.5, z: 0 });
    close(actorPose(ghost, 9).position, { x: 5, y: 3, z: 0 });
    expect(actorPose(ghost, 3).yaw).toBeCloseTo(Math.PI / 2);
  });

  it('start again if they loop', () => {
    close(actorPose({ ...ghost, loops: true }, 5).position, { x: 1, y: 1.5, z: 0 });
  });

  it('keep moving where they have moves', () => {
    const bat = {
      part: 'bat',
      moves: [{ kind: 'slide' as const, axis: 'y' as const, amount: 0.5, period: 4 }],
    };
    close(actorPose(bat, 1).position, { x: 0, y: 0.5, z: 0 });
    close(actorPose(bat, 3).position, { x: 0, y: -0.5, z: 0 });
  });

  it('carry their limbs with them', () => {
    const [, jaw] = actorPoses({ ...ghost, limbs: [{ part: 'jaw', keys: [{ at: 0, z: 1 }] }] }, 3);
    expect(jaw?.part).toBe('jaw');
    // The ghost has turned a quarter, so its front now faces along X.
    close((jaw as PartPose).position, { x: 4, y: 3, z: 0 });
  });
});
