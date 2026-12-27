import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { PerspectiveCamera } from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { rideCamera } from '../explore/ride-camera.ts';
import { ParkModels } from '../rendering/park/models.ts';
import { People } from '../rendering/people/people.ts';
import type { Eye } from '../rendering/people/people.ts';
import { TrackView } from '../rendering/track/track-view.ts';
import { ripples } from '../rendering/water.ts';
import { Ground } from '../simulation/building/ground.ts';
import { createObject, trackOf } from '../simulation/building/objects.ts';
import type { PlacedCoaster } from '../simulation/building/objects.ts';
import { frameAt } from '../simulation/coaster/track.ts';
import { seatsPerTrain, styleOf } from '../simulation/coaster/styles.ts';
import { circuitOf } from '../simulation/coaster/validation.ts';
import { trainSeatPose } from '../simulation/rides/seats.ts';
import type { PlaybackView } from '../worker/playback.ts';

/** Metres per second. Riding it properly is for the game itself. */
const SPEED = 12;

interface Props {
  readonly blueprint: string;
  /** Metres along the track where the train begins. */
  readonly at: number;
  readonly moving: boolean;
  readonly seat: boolean;
}

/** One supplied Coaster, with its track, supports, scenes and a train that goes round it. */
export function CoasterSubject({ blueprint, at, moving, seat }: Props) {
  const { camera, gl } = useThree();
  const query = useMemo(() => new URLSearchParams(location.search), []);
  const { coaster, track, models, people, circuit } = useMemo(() => {
    const placed = createObject(
      1,
      { kind: 'blueprint', definition: blueprint },
      { x: 32, z: 32, level: 0, rotation: 0 },
    ) as PlacedCoaster;
    const ground = new Ground({}, [placed], {});
    const found = circuitOf(placed);
    if (!found) throw new Error(`${blueprint} has no finished circuit`);
    return {
      coaster: placed,
      circuit: found,
      track: new TrackView(placed, { objects: [placed], paths: {}, ground }),
      models: new ParkModels(),
      people: new People(),
    };
  }, [blueprint]);
  const hasShed = query.get('shed') !== 'no';
  const distance = useRef(at || circuit.station.stopAt);
  const controls = useRef<OrbitControls>(null);

  useEffect(() => {
    const orbit = new OrbitControls(camera, gl.domElement);
    const places = trackOf(coaster).frames.map(({ position }) => position);
    const middle = (axis: 'x' | 'y' | 'z') => {
      const values = places.map((place) => place[axis]);
      return [(Math.max(...values) + Math.min(...values)) / 2, Math.max(...values)] as const;
    };
    const [turn = 30, tilt = 18, near = 1.7] = (query.get('camera') ?? '30,18,1.7')
      .split(',')
      .map(Number);
    // `look` names a place along the track, for a close view of the train, the station or a scene.
    const look = query.get('look');
    const { position } = frameAt(circuit, Number(look ?? 0));
    const target =
      look === null ? { x: middle('x')[0], y: middle('y')[1] / 3, z: middle('z')[0] } : position;
    const reach =
      look === null
        ? Math.max(middle('x')[1] - middle('x')[0], middle('z')[1] - middle('z')[0], 12)
        : 8;
    const [yaw, pitch] = [(turn * Math.PI) / 180, (tilt * Math.PI) / 180];
    orbit.target.set(target.x, target.y, target.z);
    camera.position
      .set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
      .multiplyScalar(reach * near)
      .add(orbit.target);
    orbit.update();
    controls.current = orbit;
    return () => orbit.dispose();
  }, [camera, gl, coaster, circuit, query]);
  useEffect(
    () => () => {
      track.dispose();
      models.dispose();
      people.dispose();
    },
    [track, models, people],
  );

  useFrame(({ camera: lens }, seconds) => {
    if (moving) distance.current = (distance.current + seconds * SPEED) % circuit.length;
    ripples.uTime.value += seconds;
    track.update(moving ? seconds : 0, { distance: distance.current, speed: SPEED });
    track.showShed(hasShed);
    models.showSheds(hasShed);
    const eye: Eye = {
      position: lens.position,
      fieldOfView: (lens as PerspectiveCamera).fov,
      canSee: () => true,
    };
    const playback = { train: () => ({ distance: distance.current, speed: SPEED }) };
    models.update([coaster], playback as unknown as PlaybackView, eye, seconds, 1, undefined);
    people.begin(seconds);
    const riders = query.get('riders') === 'no' ? 0 : seatsPerTrain(styleOf(coaster.style));
    const own = Number(query.get('in') ?? 0) || 0;
    for (let index = 0; index < riders; index++) {
      if (seat && index === own) continue;
      const pose = trainSeatPose(coaster, circuit, distance.current, index);
      people.add(
        {
          id: index + 1,
          position: pose.position,
          heading: Math.atan2(-pose.forward.x, -pose.forward.z),
          basis: pose,
          stance: pose.stance,
          walked: 0,
        },
        seconds,
        eye,
      );
    }
    people.end();
    if (lens instanceof PerspectiveCamera) {
      lens.fov = seat ? 68 : 45;
      if (seat) {
        const pose = trainSeatPose(coaster, circuit, distance.current, own);
        const comfort = { reducedMotion: false, reducedShake: false };
        const ahead = { yaw: 0, pitch: 0 };
        const view = rideCamera('first-person', pose, ahead, 0, 0, comfort, []);
        lens.position.copy(view.position);
        lens.quaternion.copy(view.rotation);
      } else controls.current?.update();
      lens.updateProjectionMatrix();
    }
  });
  return (
    <>
      <primitive object={track} />
      <primitive object={models} />
      <primitive object={people.group} />
    </>
  );
}
