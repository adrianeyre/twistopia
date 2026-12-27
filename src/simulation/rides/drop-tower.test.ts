import { describe, expect, it } from 'vitest';
import { rideDefinition } from '../content/catalogue.ts';
import type { DefinitionFor } from '../content/schema.ts';
import { HARDEST_BRAKING, carriageAt, legsOf } from './drop-tower.ts';
import { motionOf } from './engines.ts';

type Tower = DefinitionFor<'drop-tower'>;
type Move = Tower['motion']['moves'][number];

const towerOf = (id: string): Tower => {
  const definition = rideDefinition(id);
  if (definition.engine !== 'drop-tower') throw new Error(`${id} has another engine`);
  return definition;
};
const TOWERS = ['plunge-tower', 'frog-hopper', 'beanstalk'].map(towerOf);
const plunge = towerOf('plunge-tower');
const problemsOf = (definition: Tower) => motionOf(definition).problems();
const withMoves = (moves: readonly Move[], tower = plunge): Tower => ({
  ...tower,
  duration: moves.reduce(
    (sum, move) => sum + move.seconds * (move.kind === 'bounce' ? move.times : 1),
    0,
  ),
  motion: { ...tower.motion, moves: [...moves] },
});
const STEP = 1 / 240;

describe.each(TOWERS.map((tower) => [tower.name, tower] as const))('%s', (_, tower) => {
  const speedAt = (time: number) =>
    (carriageAt(tower, time + STEP / 2).height - carriageAt(tower, time - STEP / 2).height) / STEP;

  it('starts and ends every movement at rest', () => {
    for (const { start, seconds } of legsOf(tower)) {
      expect(Math.abs(speedAt(start))).toBeLessThan(0.02);
      expect(Math.abs(speedAt(start + seconds))).toBeLessThan(0.02);
    }
  });

  it('never pushes riders too hard as it slows down before the bottom', () => {
    let hardest = 0;
    for (let time = STEP; time < tower.duration - STEP; time += STEP) {
      const push = (speedAt(time + STEP) - speedAt(time - STEP)) / (2 * STEP);
      if (speedAt(time) < 0) hardest = Math.max(hardest, push);
    }
    expect(hardest).toBeGreaterThan(1);
    expect(hardest).toBeLessThanOrEqual(HARDEST_BRAKING * 1.01);
  });

  it('brings everybody back to where they got on', () => {
    const motion = motionOf(tower);
    for (let seat = 0; seat < motion.seats; seat++) {
      const [first, last] = [motion.seatPose(seat, 0), motion.seatPose(seat, tower.duration)];
      expect(last.position.x).toBeCloseTo(first.position.x, 6);
      expect(last.position.y).toBeCloseTo(first.position.y, 6);
      expect(last.position.z).toBeCloseTo(first.position.z, 6);
      expect(last.forward.x).toBeCloseTo(first.forward.x, 6);
    }
  });
});

describe('drop towers', () => {
  it('give each Ride its own movement', () => {
    const highest = (tower: Tower) => Math.max(...legsOf(tower).map(({ to }) => to));
    const kinds = (tower: Tower) => new Set(tower.motion.moves.map(({ kind }) => kind));
    const [tall, frog, bean] = TOWERS as [Tower, Tower, Tower];
    expect(highest(tall)).toBeGreaterThan(highest(frog) * 2);
    expect(kinds(frog)).toContain('bounce');
    expect(legsOf(bean).some(({ turns }) => turns !== 0)).toBe(true);
  });

  it('are rejected if riders would stop too suddenly', () => {
    const up: Move = { kind: 'rise', to: 20, seconds: 12, speedUp: 0.2, slowDown: 0.2 };
    const down = (slowDown: number): Move => ({
      kind: 'drop',
      to: 0,
      seconds: 3,
      speedUp: 0.4,
      slowDown,
    });
    expect(problemsOf(withMoves([up, down(0.5)]))).toEqual([]);
    expect(problemsOf(withMoves([up, down(0.05)]))).toContain(
      'riders would not slow down smoothly',
    );
  });

  it('are rejected if they leave riders in the air', () => {
    const up: Move = { kind: 'rise', to: 20, seconds: 12, speedUp: 0.2, slowDown: 0.2 };
    expect(problemsOf(withMoves([up]))).toContain('it does not end where people got on');
  });

  it('are rejected if the carriage would hit the tower, the ground or the top', () => {
    const { motion } = plunge;
    const change = (more: Partial<Tower['motion']>) =>
      problemsOf({ ...plunge, motion: { ...motion, ...more } }).join();
    expect(change({ base: motion.carriage.below })).toMatch(/touch the ground/);
    expect(change({ tower: { ...motion.tower, radius: motion.carriage.inner } })).toMatch(
      /touch the tower/,
    );
    expect(change({ tower: { ...motion.tower, top: 10 } })).toMatch(/past the top/);
  });

  it('can move other parts of the model to times of their own', () => {
    const wheel = {
      part: 'wheel',
      place: [3, 2, 0] as [number, number, number],
      kind: 'turn' as const,
      axis: 'z' as const,
      keys: [
        { at: 0, to: 0 },
        { at: 10, to: 90 },
        { at: 20, to: 360 },
      ],
    };
    const ride: Tower = { ...plunge, motion: { ...plunge.motion, trims: [wheel] } };
    expect(problemsOf(ride)).toEqual([]);
    const [carriage, moved] = motionOf(ride).parts(10);
    expect(carriage?.part).toBe('carriage');
    expect(moved).toMatchObject({ part: 'wheel', position: { x: 3, y: 2, z: 0 } });
    expect(moved?.roll).toBeCloseTo(Math.PI / 2, 6);
    const stuck = { ...wheel, keys: wheel.keys.slice(0, 2) };
    expect(problemsOf({ ...plunge, motion: { ...plunge.motion, trims: [stuck] } })).toContain(
      'wheel does not end where it began',
    );
  });
});
