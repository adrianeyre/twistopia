import { describe, expect, it } from 'vitest';
import { trackOf } from '../simulation/building/objects.ts';
import { at, build, newPark } from '../simulation/testing/parks.ts';
import type { SeatPose } from '../simulation/rides/engine.ts';
import { MOMENTS, MomentWatcher, portraitOf } from './moments.ts';

const FRAME = 1 / 60;
const seat = (x: number, y: number, up = 1): SeatPose => ({
  position: { x, y, z: 0 },
  forward: { x: 1, y: 0, z: 0 },
  up: { x: 0, y: up, z: 0 },
  stance: 'sit',
  walked: 0,
});

/** Watches a ride and lists the pictures, with the second that each was taken. */
function ride(seconds: number, poseAt: (seconds: number) => SeatPose) {
  const watcher = new MomentWatcher();
  const taken: { why: string; at: number }[] = [];
  for (let frame = 0; frame * FRAME < seconds; frame++) {
    const why = watcher.watch(poseAt(frame * FRAME), FRAME);
    if (why) taken.push({ why, at: frame * FRAME });
  }
  return taken;
}

describe('pictures on a Ride', () => {
  it('are taken on a drop and upside down', () => {
    const taken = ride(24, (now) => {
      if (now < 5) return seat(now, 30);
      if (now < 7) return seat(5 + (now - 5) * 6, 30 - (now - 5) * 14);
      return seat(17 + (now - 7) * 12, 2, now > 14 && now < 15 ? -1 : 1);
    });
    expect(taken.map(({ why }) => why).slice(0, 2)).toEqual(['drop', 'upside down']);
    expect(taken[0]?.at).toBeCloseTo(5, 0);
  });

  it('come on a gentle Ride as well', () => {
    const taken = ride(40, (now) => seat(Math.sin(now * 0.3) * 5, 1));
    expect(taken.map(({ why }) => why)).toEqual(['gentle', 'gentle']);
  });

  it('are never many, or close together', () => {
    const taken = ride(120, (now) => seat(now * 12, 10 + Math.sin(now * 2) * 9));
    expect(taken.length).toBe(MOMENTS.most);
    taken.slice(1).forEach(({ at: moment }, index) => {
      expect(moment - (taken[index]?.at ?? 0)).toBeGreaterThanOrEqual(MOMENTS.apart - FRAME);
    });
  });

  it('wait until the Ride has begun', () => {
    const taken = ride(60, (now) => seat(now < 30 ? 0 : now - 30, 1));
    expect(taken[0]?.at).toBeGreaterThan(30 + MOMENTS.settle);
  });

  it('wait while the park is paused', () => {
    const watcher = new MomentWatcher();
    for (let frame = 0; frame < 5000; frame++) {
      expect(watcher.watch(seat(0, 1), 0)).toBeUndefined();
    }
  });

  it('look back at the rider from in front, whichever way up the seat is', () => {
    const state = newPark();
    const id = build(state, { kind: 'blueprint', definition: 'timber-fang' }, at(34, 16));
    const coaster = state.objects.find((object) => object.id === id);
    if (coaster?.kind !== 'coaster') throw new Error('It is not a Coaster');
    for (const { position, forward, up } of trackOf(coaster).frames.filter(
      (_, i) => i % 50 === 0,
    )) {
      const pose: SeatPose = { position, forward, up, stance: 'sit', walked: 0 };
      const view = portraitOf(pose);
      const away = view.position.clone().sub(position);
      const ahead = away.x * forward.x + away.y * forward.y + away.z * forward.z;
      expect(ahead).toBeGreaterThan(2);
      expect(away.length()).toBeLessThan(4);
      expect(Number.isFinite(view.rotation.x)).toBe(true);
    }
  });
});
