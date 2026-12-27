import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { PARK_EDGE } from '../simulation/grid.ts';
import { PHOTO, PhotoCamera } from './photo-camera.ts';

const STILL = { right: 0, forward: 0, up: 0 };
const flat = ({ y }: { y: number }, margin: number) => y < margin;
const hill = ({ x, y }: { x: number; y: number }, margin: number) => y < margin + (x > 2 ? 3 : 0);

describe('the camera of photo mode', () => {
  it('goes the way that it looks, up as well as along', () => {
    const camera = new PhotoCamera(new Vector3(0, 5, 0), 60);
    camera.advance({ ...STILL, forward: 1 }, { yaw: 0, pitch: 0.5 }, 1, flat);
    expect(camera.position.z).toBeLessThan(-5);
    expect(camera.position.y).toBeGreaterThan(8);
    const { x } = camera.position;
    camera.advance({ ...STILL, right: 1 }, { yaw: 0, pitch: 0 }, 1, flat);
    expect(camera.position.x - x).toBeCloseTo(PHOTO.speed);
  });

  it('stays near the park and out of the ground', () => {
    const camera = new PhotoCamera(new Vector3(0, 5, 0), 60);
    const look = { yaw: 0, pitch: 0 };
    for (let second = 0; second < 90; second++) {
      camera.advance({ right: 1, forward: 0, up: 1 }, look, 1, flat);
    }
    expect(camera.position.x).toBe(PARK_EDGE + PHOTO.beyond);
    expect(camera.position.y).toBe(PHOTO.highest);
    for (let second = 0; second < 30; second++) {
      camera.advance({ ...STILL, up: -1 }, look, 1, flat);
    }
    expect(camera.position.y).toBeGreaterThanOrEqual(PHOTO.lowest);
  });

  it('is lifted over hills', () => {
    const camera = new PhotoCamera(new Vector3(0, 0.5, 0), 60);
    camera.advance({ ...STILL, right: 1 }, { yaw: 0, pitch: 0 }, 1, hill);
    expect(hill(camera.position, PHOTO.lowest)).toBe(false);
  });

  it('zooms between a long lens and a wide one', () => {
    const camera = new PhotoCamera(new Vector3(), 60);
    camera.zoom(0.001);
    expect(camera.fieldOfView).toBe(PHOTO.narrowest);
    camera.zoom(1000);
    expect(camera.fieldOfView).toBe(PHOTO.widest);
  });
});
