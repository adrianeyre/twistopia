import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { ANKLE, PLANTED, STRIDE, createSkeleton, pose, stepAt } from './skeleton.ts';
import type { Step } from './skeleton.ts';

const newStep = (): Step => ({ ahead: 0, lift: 0, heel: 0, planted: false });

describe('walking', () => {
  it('keeps a planted foot in one place on the ground', () => {
    let place: number | undefined;
    let planted = 0;
    for (let walked = 0; walked < STRIDE; walked += 0.01) {
      const { ahead, lift, planted: isPlanted } = stepAt(walked / STRIDE, newStep());
      if (!isPlanted) continue;
      planted++;
      place ??= walked + ahead;
      expect(walked + ahead).toBeCloseTo(place, 9);
      expect(lift).toBe(0);
    }
    expect(planted).toBeGreaterThan(50);
  });

  it('always has at least one foot down', () => {
    expect(PLANTED).toBeGreaterThan(0.5);
    for (let phase = 0; phase < 1; phase += 0.01) {
      const feet = [phase, phase + 0.5].map((at) => stepAt(at, newStep()).planted);
      expect(feet).toContain(true);
    }
  });

  it('never puts a foot through the ground, standing or walking', () => {
    const skeleton = createSkeleton();
    for (const moving of [0, 1]) {
      for (let walked = 0; walked < STRIDE * 2; walked += 0.03) {
        const stance = moving ? 'walk' : 'stand';
        pose(skeleton, {
          stance,
          walked,
          moving,
          seconds: walked,
          offset: 0.3,
          carrying: undefined,
          thrill: 0,
        });
        for (const side of ['left', 'right'] as const) {
          const ankle = new Vector3().applyMatrix4(skeleton[`${side}-foot`]);
          expect(ankle.y).toBeGreaterThan(ANKLE - 0.02);
        }
      }
    }
  });
});
