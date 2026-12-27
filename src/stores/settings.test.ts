import { beforeEach, describe, expect, it } from 'vitest';
import { guessGraphics } from './graphics.ts';
import {
  DEFAULT_CHOICES,
  isMotionReduced,
  isShakeReduced,
  readChoices,
  useSettings,
} from './settings.ts';

const options = () => {
  const state = useSettings.getState();
  return { shake: isShakeReduced(state), motion: isMotionReduced(state) };
};

describe('comfort settings', () => {
  beforeEach(() => {
    useSettings.setState({
      reducedShake: undefined,
      reducedMotion: undefined,
      deviceReducesMotion: false,
    });
  });

  it('start off on most devices, and on where the device asks for reduced motion', () => {
    expect(options()).toEqual({ shake: false, motion: false });
    useSettings.getState().setDeviceReducesMotion(true);
    expect(options()).toEqual({ shake: true, motion: true });
  });

  it("let the Player's choice win over the device", () => {
    useSettings.getState().setDeviceReducesMotion(true);
    useSettings.getState().setReducedMotion(false);
    expect(options()).toEqual({ shake: true, motion: false });
  });
});

describe('stored settings', () => {
  it('are read back as they were', () => {
    const choices = {
      ...DEFAULT_CHOICES,
      appearance: 'dark',
      accent: 'purple',
      graphics: 'high',
      musicVolume: 0,
      stickDeadZone: 0.3,
      keys: { use: 'KeyZ' },
      buttons: { camera: 6 },
    } as const;
    expect(readChoices(JSON.parse(JSON.stringify(choices)))).toEqual(choices);
  });

  it('are ignored where they make no sense', () => {
    const odd = {
      appearance: 'sepia',
      accent: 'beige',
      graphics: 'best',
      masterVolume: 7,
      musicVolume: '1',
      effectsVolume: Number.NaN,
      subtitles: 'yes',
      stickDeadZone: 1,
      keys: { use: 'Escape', fly: 'KeyZ', camera: 3 },
      buttons: { camera: 12, rotate: 3, seat: 1.5 },
    };
    expect(readChoices(odd)).toEqual(DEFAULT_CHOICES);
    for (const nothing of [undefined, null, [], 'text']) {
      expect(readChoices(nothing)).toEqual(DEFAULT_CHOICES);
    }
  });
});

describe('the first graphics setting', () => {
  it('suits the computer, and is never High', () => {
    const at = (renderer: string, cores = 8, memory?: number) =>
      guessGraphics({ renderer, cores, memory });
    expect(at('ANGLE (Apple, ANGLE Metal Renderer: Apple M1)')).toBe('medium');
    expect(at('ANGLE (Google, Vulkan (SwiftShader Device))')).toBe('low');
    expect(at('ANGLE (Intel, Intel(R) UHD Graphics 620)')).toBe('low');
    expect(at('ANGLE (NVIDIA, NVIDIA GeForce RTX 4080)', 16, 4)).toBe('low');
    expect(at('ANGLE (NVIDIA, NVIDIA GeForce RTX 4080)', 16, 8)).toBe('medium');
  });
});
