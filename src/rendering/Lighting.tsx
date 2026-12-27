import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { Vector3 } from 'three';
import type { Color, DirectionalLight, Fog, HemisphereLight } from 'three';
import { darknessAt, skyShareAt } from '../simulation/daylight.ts';
import { conditions } from './conditions.ts';
import { quality } from './quality.ts';
import { LIGHT, SKY_SEEN, SUN, skyReflections } from './sky.ts';

/** Moonlight is brighter than in life, because Visitors and paths must be easy to see. */
const MOONLIGHT = 0.75;

const smooth = (share: number): number => {
  const t = Math.min(1, Math.max(0, share));
  return t * t * (3 - 2 * t);
};
const mix = (from: number, to: number, share: number): number => from + (to - from) * share;

/** Works out the sky for this moment, and gives the strength and colour of the sun or moon. */
function readSky(way: Vector3, colour: Color): number {
  const { step, overcast } = conditions;
  const sky = SKY_SEEN.uniforms;
  sky.overcast.value = overcast;
  sky.spooky.value = conditions.halloween;
  if (step === undefined) {
    way.copy(SUN);
    sky.sun.value.copy(SUN);
    sky.bright.value = 1;
    sky.dark.value = sky.dusk.value = 0;
    colour.copy(LIGHT.sun);
    return 3.1;
  }
  const { body, share } = skyShareAt(step);
  const height = Math.sin(Math.PI * share);
  way.set(Math.cos(Math.PI * share) * 0.8, 0.22 + 0.78 * height, 0.5).normalize();
  // Each fades away before the other takes its place, so that shadows never jump.
  const edge = smooth(Math.min(share, 1 - share) / 0.12);
  sky.sun.value.copy(way);
  sky.bright.value = edge;
  sky.dark.value = darknessAt(step);
  const isSun = body === 'sun';
  sky.dusk.value = isSun ? 1 - smooth(Math.min(share, 1 - share) / 0.2) : 0;
  // The glow carries on into the first part of the night.
  if (!isSun) sky.dusk.value = 1 - smooth(Math.min(share, 1 - share) / 0.08);
  if (isSun) colour.lerpColors(LIGHT.lowSun, LIGHT.sun, smooth(height * 1.5));
  else colour.copy(LIGHT.moon);
  return (isSun ? 3.1 : MOONLIGHT) * edge * (1 - 0.72 * overcast);
}

/**
 * The one lighting setup, used by the game and the model viewer: a warm sun, light from the sky,
 * and reflections of that same sky. Keep new Rides to it, so that they all look alike. In the game
 * the sun and moon cross the sky, and clouds gather and clear. Everything changes slowly: nothing
 * here can flash.
 *
 * `reach` is half the width of the area that gets sharp shadows.
 */
export function Lighting({ reach }: { readonly reach?: (() => number) | undefined }) {
  const get = useThree((state) => state.get);
  const light = useRef<DirectionalLight>(null);
  const glow = useRef<HemisphereLight>(null);
  const way = useRef(new Vector3());

  useEffect(() => {
    const { gl, scene } = get();
    const map = skyReflections(gl);
    scene.environment = map.texture;
    scene.environmentIntensity = 0.85;
    return () => {
      scene.environment = null;
      map.dispose();
    };
  }, [get]);

  // The shadow map follows what is on screen, so that shadows stay crisp in a big park.
  useFrame(({ camera, scene }) => {
    const sun = light.current;
    if (!sun) return;
    const { darkness, overcast, indoors, brightness } = conditions;
    // Indoors there is only as much light as the building's own lamps give.
    const outside = 1 - indoors;
    sun.intensity = readSky(way.current, sun.color) * outside;
    if (glow.current) {
      glow.current.color.lerpColors(LIGHT.sky, LIGHT.nightSky, darkness);
      glow.current.groundColor.lerpColors(LIGHT.grass, LIGHT.nightGrass, darkness);
      // Snow on the ground throws light back up.
      glow.current.groundColor.lerp(
        LIGHT.snowGlow,
        conditions.christmas * (1 - darkness * 0.8) * 0.7,
      );
      // A room is lit by its own lamps, whatever the sky and the grass outside look like.
      glow.current.color.lerp(LIGHT.lamplight, indoors);
      glow.current.groundColor.lerp(LIGHT.lamplight, indoors * 0.8);
      const open = mix(0.55 + overcast * 0.35, 0.62, darkness);
      glow.current.intensity = mix(open, 0.12 + brightness * 1.5, indoors);
    }
    const reflected = mix(0.85 - overcast * 0.1, 0.1, darkness);
    scene.environmentIntensity = mix(reflected, 0.04 + brightness * 0.35, indoors);
    const haze = (scene.fog as Fog | null)?.color;
    haze
      ?.copy(LIGHT.haze)
      .lerp(LIGHT.duskHaze, SKY_SEEN.uniforms.dusk.value * 0.6 * (1 - overcast))
      .lerp(LIGHT.greyHaze, overcast)
      .lerp(LIGHT.spookyHaze, conditions.halloween * 0.75)
      .lerp(LIGHT.nightHaze, darkness);
    const { shadowSize, shadowReach } = quality.plan;
    const size = Math.round((reach?.() ?? 30) * shadowReach);
    if (sun.shadow.mapSize.width !== shadowSize) {
      sun.shadow.mapSize.set(shadowSize, shadowSize);
      // The next frame makes a new one of the right size.
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
    const forward = camera.getWorldDirection(new Vector3());
    const ahead = forward.y < -0.15 ? Math.min(-camera.position.y / forward.y, size) : size * 0.6;
    const centre = camera.position.clone().addScaledVector(forward, ahead);
    centre.y = 0;
    // Move in whole steps of the shadow map, or edges crawl as the camera moves.
    const step = (size * 2) / shadowSize;
    const snap = Math.max(step * 32, 0.5);
    centre.x = Math.round(centre.x / snap) * snap;
    centre.z = Math.round(centre.z / snap) * snap;
    sun.target.position.copy(centre);
    sun.position.copy(centre).addScaledVector(way.current, 180);
    sun.target.updateMatrixWorld();
    const { shadow } = sun;
    if (shadow.camera.right !== size) {
      Object.assign(shadow.camera, { left: -size, right: size, top: size, bottom: -size });
      shadow.camera.updateProjectionMatrix();
    }
  });

  return (
    <>
      <mesh frustumCulled={false} renderOrder={-1}>
        <sphereGeometry args={[400, 48, 24]} />
        <shaderMaterial args={[SKY_SEEN]} toneMapped={false} />
      </mesh>
      <hemisphereLight ref={glow} args={[LIGHT.sky, LIGHT.grass, 0.55]} />
      <directionalLight
        ref={light}
        intensity={3.1}
        color="#ffefd2"
        castShadow
        shadow-camera-near={10}
        shadow-camera-far={420}
        shadow-bias={-0.00025}
        shadow-normalBias={0.035}
      />
    </>
  );
}
