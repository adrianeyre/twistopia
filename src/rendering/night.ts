import { CanvasTexture, Color, LinearFilter, SRGBColorSpace } from 'three';
import type { WebGLProgramParametersWithUniforms } from 'three';
import { definitionOf, hasStation, trackOf } from '../simulation/building/objects.ts';
import type { PlacedObject } from '../simulation/building/objects.ts';
import type { Light } from '../simulation/content/schema.ts';
import { shedOf } from '../simulation/coaster/shed.ts';
import { ALL_PLOTS, parkBounds } from '../simulation/building/plots.ts';
import { spotMiddle, tileAt, tileKey } from '../simulation/grid.ts';
import { wayOf } from '../simulation/rides/way.ts';

/**
 * Light from lamps and Rides after dark. Hundreds of real lights would be far too slow, so their
 * pools of light are painted on one picture of all the land, seen from above. Every surface looks
 * itself up there. The picture never flickers, and it fades in as the sky gets dark.
 */

const PIXELS = 1536;
/** All the land that a park could reach, in metres. */
const WHOLE = parkBounds(ALL_PLOTS);
const ACROSS = WHOLE.maxX - WHOLE.minX;

const canvas = typeof document === 'undefined' ? undefined : document.createElement('canvas');
if (canvas) canvas.width = canvas.height = PIXELS;
const texture = new CanvasTexture(canvas as HTMLCanvasElement);
texture.colorSpace = SRGBColorSpace;
texture.flipY = false;
// Smaller copies would smear lamps near the edge of the park over the fields outside it.
texture.generateMipmaps = false;
texture.minFilter = LinearFilter;

/** Shared by every material, so one change reaches them all. */
export const surroundings = {
  /** From 0 in the day to 1 at night. */
  uDark: { value: 0 },
  /** From 0 when it is dry to 1 in the rain. */
  uWet: { value: 0 },
  uLamps: { value: texture },
  /** From 0 for bare ground to 1 for deep snow, at Christmas. */
  uSnow: { value: 0 },
  /** From 0 for green leaves to 1 for the reds and golds of Halloween. */
  uAutumn: { value: 0 },
};

/** Lets a material be lit by lamps. `place` is GLSL for the park position of a vertex. */
export function addLampLight(
  shader: WebGLProgramParametersWithUniforms,
  place = 'modelMatrix * vec4(transformed, 1.0)',
  strength = '1.0',
): void {
  Object.assign(shader.uniforms, surroundings);
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vPark;')
    .replace('#include <project_vertex>', `#include <project_vertex>\nvPark = (${place}).xyz;`);
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <common>',
      /* glsl */ `#include <common>
      varying vec3 vPark;
      uniform float uDark;
      uniform float uWet;
      uniform float uSnow;
      uniform float uAutumn;
      uniform sampler2D uLamps;
      vec3 lampLight() {
        vec3 pool = texture2D(uLamps, (vPark.xz - vec2(${WHOLE.minX.toFixed(1)}, ${WHOLE.minZ.toFixed(1)})) / ${ACROSS.toFixed(1)}).rgb;
        return pool * uDark * 1.5 * (1.0 - smoothstep(6.0, 16.0, vPark.y));
      }`,
    )
    .replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      totalEmissiveRadiance += diffuseColor.rgb * lampLight() * ${strength};`,
    );
}

interface Pool extends Light {
  readonly x: number;
  readonly z: number;
}

const COASTER_LIGHT: Light = { colour: '#ffcf8a', radius: 6 };
/** Track any higher than this is too far up to light the ground. */
const LOW_TRACK = 7;

/** Every pool of light in the park. */
export function poolsOf(objects: readonly PlacedObject[]): Pool[] {
  return objects.flatMap((object): Pool[] => {
    if (object.kind !== 'coaster') {
      const definition = definitionOf(object);
      const light = 'light' in definition ? definition.light : undefined;
      const { x, z } = spotMiddle(object, definition.size);
      if (!light) return [];
      return [{ ...light, x, z }, ...wayLights(object, light.colour)];
    }
    const { frames } = trackOf(object);
    const ground = frames[0]?.position.y ?? 0;
    const start = frames[Math.min(72, frames.length - 1)]?.position;
    const station =
      hasStation(object) && start ? [{ ...COASTER_LIGHT, radius: 12, ...flat(start) }] : [];
    // No light gets out of a building.
    const inside = shedOf(object)?.tiles;
    const track = frames.filter(
      ({ position }, index) =>
        index % 48 === 0 &&
        position.y - ground < LOW_TRACK &&
        !inside?.has(tileKey(tileAt(position.x, position.z))),
    );
    return [...station, ...track.map(({ position }) => ({ ...COASTER_LIGHT, ...flat(position) }))];
  });
}

/** Lamps along a railway or under a beam. Those on masts and beacons are too high up. */
function wayLights(object: PlacedObject, colour: string): Pool[] {
  const way = wayOf(object);
  if (!way || ['cable', 'air'].includes(way.definition.motion.track.kind)) return [];
  return way.frames
    .filter((_, index) => index % 14 === 0 && !way.isInStation(index))
    .map(({ position }) => ({ colour, radius: 5, ...flat(position) }));
}

const flat = ({ x, z }: { x: number; z: number }) => ({ x, z });

let painted = '';
const shade = new Color();

/** Paints the picture again if any light has changed. */
export function paintLamps(objects: readonly PlacedObject[]): void {
  const pools = poolsOf(objects);
  const signature = pools.map(({ x, z, radius, colour }) => `${x} ${z} ${radius} ${colour}`).join();
  if (signature === painted) return;
  painted = signature;
  const context = canvas?.getContext('2d');
  if (!context) return;
  const scale = PIXELS / ACROSS;
  context.globalCompositeOperation = 'source-over';
  context.fillStyle = '#000000';
  context.fillRect(0, 0, PIXELS, PIXELS);
  context.globalCompositeOperation = 'lighter';
  for (const { x, z, radius, colour } of pools) {
    const [across, down, reach] = [
      (x - WHOLE.minX) * scale,
      (z - WHOLE.minZ) * scale,
      radius * scale,
    ];
    const gradient = context.createRadialGradient(across, down, 0, across, down, reach);
    shade.set(colour);
    for (let stop = 0; stop <= 8; stop++) {
      const share = stop / 8;
      gradient.addColorStop(
        share,
        `#${shade
          .clone()
          .multiplyScalar(0.62 * (1 - share ** 2) ** 2)
          .getHexString()}`,
      );
    }
    context.fillStyle = gradient;
    context.fillRect(across - reach, down - reach, reach * 2, reach * 2);
  }
  // Nothing may be lit at the very edge, because everything beyond it copies the last pixel.
  context.globalCompositeOperation = 'source-over';
  context.strokeStyle = '#000000';
  context.lineWidth = 2;
  context.strokeRect(0, 0, PIXELS, PIXELS);
  texture.needsUpdate = true;
}
