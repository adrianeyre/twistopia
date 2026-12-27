import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { ACESFilmicToneMapping } from 'three';
import type { PerspectiveCamera } from 'three';
import { FIELD_OF_VIEW } from '../explore/ride-camera.ts';
import type { ParkSession } from '../session/park-session.ts';
import { tell, useGame } from '../stores/game.ts';
import { GRAPHICS_PLANS, graphicsOf } from '../stores/graphics.ts';
import { useSettings } from '../stores/settings.ts';
import type { Graphics } from '../stores/settings.ts';
import { Lighting } from './Lighting.tsx';
import { onModelFailed } from './models/library.ts';
import { isMeasuring } from './measuring.ts';
import { World } from './park/world.ts';
import { photograph, takePortrait } from './pictures.ts';
import { HORIZON } from './sky.ts';

/** Shadows reach this far from the point that the camera looks at, in metres. */
const SHADOWS = { nearest: 34, furthest: 125 } as const;

function shadowReach(session: ParkSession): number {
  const { view, photo } = useGame.getState();
  if (photo) return 70;
  if (view === 'explore') return 48;
  const wanted = session.build.camera.now.distance * 0.95;
  // Whole steps, so that shadow edges do not shimmer during a slow zoom.
  const reach = Math.min(SHADOWS.furthest, Math.max(SHADOWS.nearest, wanted));
  return Math.round(reach / 12) * 12;
}

function Park({ session }: { readonly session: ParkSession }) {
  const world = useMemo(() => new World(), []);
  useEffect(() => () => world.dispose(), [world]);
  useEffect(
    () =>
      onModelFailed((name) =>
        tell(`The model "${name}" could not be loaded, so a plain block stands in for it.`),
      ),
    [],
  );

  // Before anything else, so that shadows and models all follow the same camera.
  useFrame((state, seconds) => {
    const camera = state.camera as PerspectiveCamera;
    const place = session.advance(seconds);
    const { position, rotation, fieldOfView } = place;
    // A picture is drawn first and then covered, so that it is never seen on the screen.
    const portrait = session.takePortrait();
    if (portrait)
      takePortrait(state, portrait, (view, height) => world.update(session, view, 0, height, true));
    camera.position.copy(position);
    camera.quaternion.copy(rotation);
    if (camera.fov !== fieldOfView) {
      camera.fov = fieldOfView;
      camera.updateProjectionMatrix();
    }
    world.update(session, camera, seconds, state.size.height * state.viewport.dpr);
  }, -1);
  const get = useThree((state) => state.get);
  useEffect(() => session.hire(() => photograph(get())), [session, get]);
  useEffect(() => {
    if (isMeasuring()) window.measured = { session, world, gl: get().gl, camera: get().camera };
  }, [session, world, get]);
  useFrame(({ gl, scene, camera }) => world.reflect(gl, scene, camera as PerspectiveCamera));

  return <primitive object={world} />;
}

const dprFor = (graphics: Graphics) => {
  const isPhone = window.matchMedia('(pointer: coarse)').matches;
  // A phone is held close, and has far fewer pixels to fill than a computer.
  const sharpness = Math.max(GRAPHICS_PLANS[graphics].sharpness, isPhone ? 1.1 : 0);
  return Math.min(sharpness, window.devicePixelRatio * Math.min(1, sharpness));
};

const SLOW_FRAME = 1 / 42;
const QUICK_FRAME = 1 / 58;

/** Draws fewer pixels on a computer that cannot keep up, and more again once it can. */
function Sharpness() {
  const setDpr = useThree((state) => state.setDpr);
  const graphics = useSettings(graphicsOf);
  const seen = useRef({ frames: 0, seconds: 0, share: 1 });
  useEffect(() => {
    // Another setting starts afresh, at its own sharpness.
    seen.current = { frames: 0, seconds: 0, share: 1 };
    setDpr(dprFor(graphics));
  }, [graphics, setDpr]);
  useFrame((_, seconds) => {
    const now = seen.current;
    // A single very long frame is a hidden tab or a loading model, not a slow computer.
    if (seconds > 0.25 || isMeasuring()) return;
    now.frames++;
    now.seconds += seconds;
    if (now.frames < 45) return;
    const average = now.seconds / now.frames;
    const before = now.share;
    if (average > SLOW_FRAME) now.share = Math.max(0.5, now.share - 0.15);
    else if (average < QUICK_FRAME) now.share = Math.min(1, now.share + 0.05);
    if (now.share !== before) setDpr(dprFor(graphics) * now.share);
    now.frames = 0;
    now.seconds = 0;
  });
  return null;
}

/**
 * Browsers take the graphics card away after a driver fault, or when a computer wakes up. The
 * simulation is not on the graphics card, so the park only waits. three.js sends everything to
 * the card again when it comes back.
 */
function ContextWatch({ session }: { readonly session: ParkSession }) {
  const canvas = useThree(({ gl }) => gl.domElement);
  useEffect(() => {
    const lose = () => session.goBlind();
    const restore = () => session.seeAgain();
    canvas.addEventListener('webglcontextlost', lose);
    canvas.addEventListener('webglcontextrestored', restore);
    // A canvas that has just been made can draw, whatever happened to the one before it.
    restore();
    return () => {
      canvas.removeEventListener('webglcontextlost', lose);
      canvas.removeEventListener('webglcontextrestored', restore);
    };
  }, [canvas, session]);
  return null;
}

export function Scene({ session }: { readonly session: ParkSession }) {
  return (
    <Canvas
      shadows="percentage"
      gl={{ toneMapping: ACESFilmicToneMapping }}
      camera={{ fov: FIELD_OF_VIEW, near: 0.1, far: 1000 }}
      aria-label="3D view of the park"
      role="img"
    >
      <fog attach="fog" args={[HORIZON, 170, 620]} />
      <Park session={session} />
      <Lighting reach={() => shadowReach(session)} />
      <Sharpness />
      <ContextWatch session={session} />
    </Canvas>
  );
}
