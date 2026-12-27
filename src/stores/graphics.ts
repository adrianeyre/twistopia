import type { Graphics } from './settings.ts';

/** What each graphics setting draws. Changing it takes effect at once, without a restart. */
export interface GraphicsPlan {
  readonly name: string;
  readonly help: string;
  /** The most pixels to draw for each pixel of the page. */
  readonly sharpness: number;
  /** Pixels along one side of the shadow map. */
  readonly shadowSize: number;
  /** A share of the usual distance that shadows reach. */
  readonly shadowReach: number;
  /** Changes how far away a model gives way to a simpler one. Lower gives way sooner. */
  readonly detail: number;
  /** A share of the drops of rain. */
  readonly rain: number;
  /** How sharp the reflections in a hall of mirrors are, as a share of the usual. */
  readonly mirrors: number;
  /** People smaller than this on the screen are drawn without hands, feet or glasses. */
  readonly limbs: number;
}

export const GRAPHICS_PLANS: Readonly<Record<Graphics, GraphicsPlan>> = {
  low: {
    name: 'Low',
    help: 'For older computers. Shadows are short and soft, and distant things are simpler.',
    sharpness: 0.75,
    shadowSize: 1024,
    shadowReach: 0.6,
    detail: 0.45,
    rain: 0.3,
    mirrors: 0.5,
    limbs: 0.05,
  },
  medium: {
    name: 'Medium',
    help: 'For most computers from the last few years.',
    sharpness: 1.5,
    shadowSize: 2048,
    shadowReach: 0.85,
    detail: 0.75,
    rain: 0.65,
    mirrors: 0.8,
    limbs: 0.025,
  },
  high: {
    name: 'High',
    help: 'For fast graphics cards. Everything is as sharp as the screen allows.',
    sharpness: 2,
    shadowSize: 4096,
    shadowReach: 1,
    detail: 1,
    rain: 1,
    mirrors: 1,
    limbs: 0.008,
  },
};

const SLOW_GRAPHICS =
  /swiftshader|llvmpipe|softpipe|basic render|software|(HD|UHD) Graphics|Mali|Adreno|PowerVR/i;

interface Device {
  /** The name of the graphics card, if the browser gives it. */
  readonly renderer: string;
  readonly cores: number;
  /** Gigabytes, or undefined where the browser does not say. */
  readonly memory: number | undefined;
}

/** A careful guess for the first visit. High is only ever the Player's own choice. */
export const guessGraphics = ({ renderer, cores, memory }: Device): Graphics =>
  SLOW_GRAPHICS.test(renderer) || cores <= 2 || (memory !== undefined && memory <= 4)
    ? 'low'
    : 'medium';

/** What this computer can draw with, or undefined if it has no WebGL 2. */
export function findRenderer(): string | undefined {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return undefined;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const name: unknown = gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
    // Browsers only allow a few of these at a time, so it is given back straight away.
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return String(name);
  } catch {
    return undefined;
  }
}

let guess: Graphics | undefined;
function deviceGraphics(): Graphics {
  guess ??= guessGraphics({
    renderer: findRenderer() ?? '',
    cores: navigator.hardwareConcurrency || 4,
    memory: (navigator as { deviceMemory?: number }).deviceMemory,
  });
  return guess;
}

/** The setting in force: the Player's own choice, or else what suits this computer. */
export const graphicsOf = ({ graphics }: { readonly graphics: Graphics | undefined }): Graphics =>
  graphics ?? deviceGraphics();
