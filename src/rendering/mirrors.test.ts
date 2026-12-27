import { Matrix4, PerspectiveCamera, PlaneGeometry, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { panelsIn, placePanels, planesInView } from './mirrors.ts';
import type { Panel } from './mirrors.ts';
import type { Model } from './models/library.ts';

const glass = (x: number, y: number, z: number, wide = 2, high = 2, turn = 0) =>
  new PlaneGeometry(wide, high).rotateY(turn).translate(x, y, z);
const modelWith = (...pieces: ReturnType<typeof glass>[]): Model =>
  ({
    levels: [
      { parts: new Map([['inside', pieces.map((geometry) => ({ geometry, surface: 'mirror' }))]]) },
    ],
  }) as unknown as Model;

const lookingFrom = (x: number, z: number, panels: readonly Panel[]) => {
  const camera = new PerspectiveCamera(68, 1.6, 0.1, 100);
  camera.position.set(x, 1.6, z);
  camera.updateMatrixWorld();
  const view = new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  return planesInView(panels, camera.position, view);
};

describe('mirrors', () => {
  it('are found wherever a room has a flat piece of glass', () => {
    const [panel] = panelsIn(modelWith(glass(1, 1.2, -3)));
    expect(panel?.normal.z).toBeCloseTo(1);
    expect(panel?.middle.distanceTo(new Vector3(1, 1.2, -3))).toBeLessThan(1e-6);
    expect(panel?.across.length()).toBeCloseTo(1);
    expect(panel?.up).toBeCloseTo(1);
  });

  it('leave small, bent and sloping glass to the cheap way', () => {
    const bent = new PlaneGeometry(2, 2, 6, 1);
    const position = bent.getAttribute('position');
    for (let corner = 0; corner < position.count; corner++) {
      position.setZ(corner, Math.sin(position.getX(corner) * 2) * 0.2);
    }
    const sloping = new PlaneGeometry(2, 2).rotateX(0.5);
    expect(panelsIn(modelWith(glass(0, 1, 0, 0.4, 0.4), bent, sloping))).toEqual([]);
  });

  it('count once for each flat plane, however many pieces lie along it', () => {
    const panels = panelsIn(modelWith(glass(-1.2, 1.2, -3), glass(1.2, 1.2, -3)));
    expect(panels).toHaveLength(2);
    expect(lookingFrom(0, 0, panels).size).toBe(1);
  });

  it('are left out behind the camera, behind other glass, and from the back', () => {
    const behind = panelsIn(modelWith(glass(0, 1.2, 3, 2, 2, Math.PI)));
    expect(lookingFrom(0, 0, behind).size).toBe(0);
    const facingAway = panelsIn(modelWith(glass(0, 1.2, -3, 2, 2, Math.PI)));
    expect(lookingFrom(0, 0, facingAway).size).toBe(0);
    const hidden = panelsIn(modelWith(glass(0, 1.2, -2, 8, 3), glass(0, 1.2, -4)));
    expect(lookingFrom(0, 0, hidden).size).toBe(1);
  });

  it('matter more when they are nearer', () => {
    const panels = panelsIn(modelWith(glass(-1, 1.2, -2, 1.5), glass(1.5, 1.2, -6, 1.5)));
    const shares = [...lookingFrom(0, 0, panels).values()].sort((a, b) => b.share - a.share);
    expect(shares[0]?.plane.constant).toBeCloseTo(2);
    expect(shares[0]?.share).toBeGreaterThan((shares[1]?.share ?? 0) * 2);
  });

  it('turn with their building', () => {
    const matrix = new Matrix4().makeRotationY(Math.PI / 2).setPosition(10, 2, 5);
    const [panel] = placePanels(panelsIn(modelWith(glass(0, 1, -3))), matrix);
    expect(panel?.normal.x).toBeCloseTo(1);
    expect(panel?.middle.x).toBeCloseTo(7);
    expect(panel?.middle.y).toBeCloseTo(3);
  });
});
