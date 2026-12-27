import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ACESFilmicToneMapping, Matrix4, PerspectiveCamera, Quaternion, Vector3 } from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { placeOf } from '../simulation/carrying.ts';
import { BLUEPRINTS, RIDES, STALLS } from '../simulation/content/catalogue.ts';
import type { Place } from '../simulation/content/schema.ts';
import { carTimes } from '../simulation/rides/engine.ts';
import type { DrivenCar } from '../simulation/rides/engine.ts';
import { motionOf } from '../simulation/rides/engines.ts';
import { layWay } from '../simulation/rides/way.ts';
import type { Motion } from '../simulation/rides/engines.ts';
import { ACT_IDS } from '../simulation/staff/acts.ts';
import { nextRandom } from '../simulation/random.ts';
import { conditions } from '../rendering/conditions.ts';
import { Mirrors, hideAllBut, panelsIn } from '../rendering/mirrors.ts';
import type { Room } from '../rendering/mirrors.ts';
import { surroundings } from '../rendering/night.ts';
import { STEPS_PER_MONTH, STEPS_PER_SECOND } from '../simulation/calendar.ts';
import { Lighting } from '../rendering/Lighting.tsx';
import { ModelBatch } from '../rendering/models/batch.ts';
import { INSIDE_PART, isInsideModel } from '../rendering/park/interiors.ts';
import { requestModel } from '../rendering/models/library.ts';
import type { Model } from '../rendering/models/library.ts';
import { partMatrix } from '../rendering/models/parts.ts';
import { WayView } from '../rendering/track/way-view.ts';
import { ripples } from '../rendering/water.ts';
import { People, basisOf } from '../rendering/people/people.ts';
import type { Items } from '../rendering/people/people.ts';
import { CoasterSubject } from './CoasterSubject.tsx';

/** Every built model, found by looking in the folder. */
const NAMES = Object.keys(import.meta.glob('/public/models/*.glb', { query: '?url' }))
  .map((path) => path.replace(/^.*\/|\.glb$/g, ''))
  .sort();
/** A whole Coaster is named by its Blueprint, because it is more than one model. */
const COASTERS = BLUEPRINTS.map(({ id }) => id);

/** Settings live in the address, so that a view can be shared or photographed again. */
interface View {
  readonly model: string;
  readonly level: number;
  readonly moving: boolean;
  readonly seat: boolean;
  readonly at: number;
  readonly night: boolean;
}

function readView(): View {
  const query = new URLSearchParams(location.search);
  const model = query.get('model') ?? '';
  return {
    model: NAMES.includes(model) || COASTERS.includes(model) ? model : (NAMES[0] ?? ''),
    level: Math.min(2, Math.max(0, Number(query.get('level') ?? 0) || 0)),
    moving: query.get('moving') !== 'no',
    seat: query.get('seat') === 'yes',
    at: Number(query.get('at') ?? 0) || 0,
    night: query.get('night') === 'yes',
  };
}

export function Viewer() {
  const [view, setView] = useState(readView);
  /** The last model to arrive, or the name of one that could not. */
  const [found, setFound] = useState<Model | string>();
  const model = typeof found === 'object' && found.name === view.model ? found : undefined;
  const isCoaster = COASTERS.includes(view.model);
  const failed = found === view.model;
  const change = (next: Partial<View>) => setView((before) => ({ ...before, ...next }));

  useEffect(() => {
    const query = new URLSearchParams(location.search);
    query.set('model', view.model);
    query.set('level', String(view.level));
    query.set('moving', view.moving ? 'yes' : 'no');
    query.set('seat', view.seat ? 'yes' : 'no');
    query.set('night', view.night ? 'yes' : 'no');
    history.replaceState(null, '', `?${query}`);
  }, [view]);

  useEffect(() => {
    // Parks open at nine, so a little over half a month later it is the middle of the evening.
    conditions.step = view.night ? STEPS_PER_MONTH * 0.56 : undefined;
    conditions.darkness = surroundings.uDark.value = view.night ? 1 : 0;
  }, [view.night]);

  useEffect(() => {
    if (isCoaster) return;
    const timer = setInterval(() => {
      const state = requestModel(view.model);
      if (state.status === 'loading') return;
      clearInterval(timer);
      setFound(state.status === 'ready' ? state.model : view.model);
    }, 50);
    return () => clearInterval(timer);
  }, [view.model, isCoaster]);

  const ride = RIDES.find((definition) => definition.model === view.model);
  const isWorn = view.model === 'person' || view.model.startsWith('costume-');
  return (
    <main>
      <div className="view">
        <Canvas
          shadows="percentage"
          dpr={[1, 2]}
          gl={{ toneMapping: ACESFilmicToneMapping, preserveDrawingBuffer: true }}
          camera={{ fov: 45, near: 0.05, far: 900 }}
        >
          <Lighting />
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <circleGeometry args={[300, 64]} />
            <meshStandardMaterial color="#7f9a63" roughness={1} />
          </mesh>
          {isCoaster && (
            <CoasterSubject
              key={view.model}
              blueprint={view.model}
              at={view.at}
              moving={view.moving}
              seat={view.seat}
            />
          )}
          {model && !isWorn && <Subject model={model} view={view} />}
          {isWorn && <Crowd key={view.model} level={view.level} model={view.model} />}
        </Canvas>
      </div>
      <form className="panel viewer-panel" onSubmit={(event) => event.preventDefault()}>
        <h1>Model viewer</h1>
        <label>
          Model{' '}
          <select value={view.model} onChange={(event) => change({ model: event.target.value })}>
            {[...NAMES, ...COASTERS].map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <fieldset>
          <legend>Detail level</legend>
          {[0, 1, 2].map((level) => (
            <label key={level}>
              <input
                type="radio"
                name="level"
                checked={view.level === level}
                onChange={() => change({ level })}
              />{' '}
              {['Full', 'Middle', 'Far'][level]}
              {model &&
                `, ${Math.round(model.levels[level]?.triangles ?? 0).toLocaleString()} triangles`}
            </label>
          ))}
        </fieldset>
        <label>
          <input
            type="checkbox"
            checked={view.night}
            onChange={(event) => change({ night: event.target.checked })}
          />{' '}
          At night
        </label>
        {(ride || isCoaster) && (
          <>
            <label>
              <input
                type="checkbox"
                checked={view.moving}
                onChange={(event) => change({ moving: event.target.checked })}
              />{' '}
              Moving
            </label>
            <label>
              <input
                type="checkbox"
                checked={view.seat}
                onChange={(event) => change({ seat: event.target.checked })}
              />{' '}
              From a seat
            </label>
          </>
        )}
        <p role="status">
          {failed
            ? 'This model could not be loaded.'
            : model || isCoaster
              ? 'Drag to turn. Scroll to zoom.'
              : 'Loading…'}
        </p>
      </form>
    </main>
  );
}

/** Everybody who can be hired, and what they wear. */
const STAFF = [
  { role: 'mechanic', act: null },
  { role: 'cleaner', act: null },
  ...ACT_IDS.map((act) => ({ role: 'entertainer', act }) as const),
] as const;
const STANCES = ['walk', 'stand', 'sit', 'astride', 'slide', 'fly'] as const;

/** One of everything that people carry, spread over the row. */
const inPlace = (place: Place) =>
  STALLS.filter(({ product }) => placeOf(product) === place).map(({ product }) => product.model);
const nth = (place: Place, index: number) => inPlace(place)[index % inPlace(place).length];
const OUTFITS: readonly Items[] = Array.from({ length: 24 }, (_, index) => ({
  hand: index % 2 === 0 ? nth('hand', index / 2) : undefined,
  arm: index % 3 === 1 ? nth('arm', index) : undefined,
  head: index % 3 !== 1 ? nth('head', index) : undefined,
  balloon: index % 4 === 1 ? nth('balloon', index) : undefined,
}));

/**
 * People in every pose, or the one member of staff who wears a costume, because a body or a
 * costume in pieces shows nothing useful.
 */
function Crowd({ level, model }: { readonly level: number; readonly model: string }) {
  const { camera, gl } = useThree();
  const people = useMemo(() => new People(), []);
  useEffect(() => {
    const orbit = new OrbitControls(camera, gl.domElement);
    const [turn, tilt, away] = (new URLSearchParams(location.search).get('camera') ?? '200,8,6')
      .split(',')
      .map(Number) as [number, number, number];
    const [yaw, pitch] = [(turn * Math.PI) / 180, (tilt * Math.PI) / 180];
    orbit.target.set(0, 0.95, 0);
    camera.position
      .set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
      .multiplyScalar(away)
      .add(orbit.target);
    orbit.update();
    return () => {
      orbit.dispose();
      people.dispose();
    };
  }, [camera, gl, people]);
  useFrame(({ clock }, seconds) => {
    // Being nearer or further away is what changes the level, so pretend to be there.
    const eye = {
      position: new Vector3(0, 1, [0, 12, 200][level]),
      fieldOfView: 45,
      canSee: () => true,
    };
    people.begin(seconds);
    const isAlone = model !== 'person';
    const staff = isAlone
      ? STAFF.filter(({ role, act }) => model === `costume-${act ?? role}`)
      : STAFF.slice(0, 3);
    staff.forEach(({ role, act }, index) => {
      const position = isAlone ? { x: 0, y: 0, z: 0 } : { x: index * 1.4 - 1.4, y: 0, z: -1.8 };
      const walked = clock.elapsedTime * 1.3 + index * 0.3;
      people.add(
        { id: index, position, heading: 0, stance: 'walk', walked, role, act },
        seconds,
        eye,
        level === 0,
      );
    });
    for (let index = 0; index < (isAlone ? 0 : 12); index++) {
      const stance = STANCES[index % STANCES.length] ?? 'walk';
      const seat = { walk: 0, stand: 0, sit: 0.45, astride: 1, slide: 0.03, fly: 0.9 }[stance];
      people.add(
        {
          id: index,
          position: { x: ((index % 6) - 2.5) * 0.95, y: seat, z: index < 6 ? 0 : 1.6 },
          heading: 0,
          stance,
          walked: stance === 'walk' ? clock.elapsedTime * 1.3 + index * 0.3 : 0,
          items: stance === 'walk' || stance === 'stand' ? OUTFITS[index] : undefined,
        },
        seconds,
        eye,
        level === 0,
      );
    }
    people.end();
  });
  return <primitive object={people.group} />;
}

/** Drives the cars of a Ride as the Worker would, with a Visitor in every seat. */
class Traffic {
  cars: readonly DrivenCar[] | undefined;
  #step = 0;
  #random = 1;

  driveTo(motion: Motion, seconds: number): readonly DrivenCar[] | null {
    const { drive, seats } = motion;
    if (!drive) return null;
    const last = Math.floor(seconds * STEPS_PER_SECOND);
    if (!this.cars || last < this.#step) [this.cars, this.#step] = [this.cars ?? drive.begin(), 0];
    const taken = Array.from({ length: seats }, (_, seat) => seat);
    while (this.#step < last) {
      this.#step++;
      this.cars = drive.step(this.cars, this.#step / STEPS_PER_SECOND, undefined, taken, () => {
        const { value, state } = nextRandom(this.#random);
        this.#random = state;
        return value;
      });
    }
    return this.cars;
  }
}

/** Everybody on a `one-by-one` Ride that has been busy for a while. The newest rider is last. */
function tripsAt(motion: Motion, seconds: number) {
  const clock = seconds + motion.duration;
  const newest = Math.floor(clock / motion.interval);
  return Array.from({ length: motion.seats }, (_, index) => {
    const run = newest - motion.seats + 1 + index;
    return { run, seconds: clock - run * motion.interval };
  }).filter((trip) => trip.run >= 0 && trip.seconds < motion.runTime(trip.run));
}

function Subject({ model, view }: { readonly model: Model; readonly view: View }) {
  const { camera, gl } = useThree();
  const batch = useMemo(() => new ModelBatch(model), [model]);
  const ride = RIDES.find((definition) => definition.model === model.name);
  /** Some Rides lay a track of their own, which is not part of the model. */
  const track = useMemo(
    () => (ride?.engine === 'transport' ? new WayView(layWay(ride)) : undefined),
    [ride],
  );
  const seconds = useRef(view.at);
  const controls = useRef<OrbitControls>(null);
  const people = useMemo(() => new People(), []);
  const traffic = useMemo(() => new Traffic(), []);
  const query = useMemo(() => {
    const settings = new URLSearchParams(location.search);
    return {
      /** Fills every seat, which shows at once whether people fit. */
      riders: settings.get('riders') === 'yes',
      sitIn: Number(settings.get('in') ?? 0) || 0,
    };
  }, []);

  useEffect(() => {
    const orbit = new OrbitControls(camera, gl.domElement);
    const { center, radius } = model.bounds;
    const address = new URLSearchParams(location.search);
    const [turn, tilt, near] = (address.get('camera') ?? '30,18,2.6').split(',').map(Number);
    const [yaw, pitch] = [((turn ?? 30) * Math.PI) / 180, ((tilt ?? 18) * Math.PI) / 180];
    const height = Number(address.get('height') ?? NaN);
    orbit.target.copy(center);
    if (Number.isFinite(height)) orbit.target.y = height;
    camera.position
      .copy(orbit.target)
      .add(
        new Vector3(
          Math.sin(yaw) * Math.cos(pitch),
          Math.sin(pitch),
          Math.cos(yaw) * Math.cos(pitch),
        ).multiplyScalar(radius * (near ?? 2.6)),
      );
    orbit.update();
    controls.current = orbit;
    return () => orbit.dispose();
  }, [camera, gl, model]);

  useEffect(() => () => batch.dispose(), [batch]);
  const mirrors = useMemo(() => new Mirrors(), []);
  const panels = useMemo(() => panelsIn(model), [model]);
  /** One object for as long as the model stays the same, so that its pictures are kept. */
  const room = useMemo((): Room | undefined => {
    const interior = RIDES.find((definition) => definition.model === model.name)?.interior;
    if (!interior) return undefined;
    const [from, to] = [interior.from, interior.to].map(([x, y, z]) => ({ x, y, z })) as [
      Room['from'],
      Room['to'],
    ];
    return { from, to };
  }, [model]);
  useEffect(() => () => mirrors.dispose(), [mirrors]);
  useEffect(() => () => people.dispose(), [people]);
  useEffect(() => () => track?.dispose(), [track]);

  useFrame((frame, elapsed) => {
    const camera = frame.camera as PerspectiveCamera;
    const motion = ride && motionOf(ride);
    if (view.moving) seconds.current += elapsed;
    ripples.uTime.value = seconds.current;
    const length =
      motion?.flow === 'by-car' ? motion.interval * motion.cars : (motion?.duration ?? 1);
    const flow = motion?.flow;
    const time = flow === 'one-by-one' ? seconds.current : seconds.current % length;
    const cars = motion ? traffic.driveTo(motion, time) : null;
    const walkers = motion && flow === 'one-by-one' ? tripsAt(motion, time) : [];
    people.begin(elapsed);
    if (motion && query.riders) {
      // Cars leave one after another, and so does each rider of a `one-by-one` Ride.
      const trips =
        flow === 'by-car'
          ? carTimes(time, motion)
          : flow === 'one-by-one'
            ? walkers
            : [{ run: 0, seconds: time }];
      for (const [trip, { run, seconds: since }] of trips.entries()) {
        for (let seat = 0; seat < (flow === 'one-by-one' ? 1 : motion.seats); seat++) {
          if (view.seat && trip === 0 && seat === query.sitIn) continue;
          if (since > motion.runTime(run)) continue;
          const pose = motion.seatPose(seat, since, { run, cars, clock: time });
          people.add(
            {
              id: trip * motion.seats + seat + 1,
              position: pose.position,
              heading: Math.atan2(-pose.forward.x, -pose.forward.z),
              basis: basisOf(pose),
              stance: pose.stance,
              walked: pose.walked,
              seated: pose.seated,
            },
            elapsed,
            { position: camera.position, fieldOfView: 45, canSee: () => true },
          );
        }
      }
    }
    people.end();
    batch.begin();
    if (motion) {
      batch.place(view.level, 'static', new Matrix4());
      const isInside = ride !== undefined && isInsideModel(ride, camera.position);
      if (isInside) batch.place(view.level, INSIDE_PART, new Matrix4());
      conditions.indoors = isInside ? 1 : 0;
      conditions.brightness = ride?.interior?.brightness ?? 0;
      surroundings.uDark.value = Math.max(conditions.darkness, conditions.indoors);
      const live = { cars, ...(query.riders && { trips: walkers }) };
      for (const pose of motion.parts(time, live)) {
        if (!isInside && pose.part.startsWith(INSIDE_PART)) continue;
        batch.place(view.level, pose.part, partMatrix(pose, new Matrix4()));
      }
    } else {
      // The kinds of one thing, such as hats, stand side by side.
      const parts = [...(model.levels[view.level]?.parts.keys() ?? [])];
      const kinds = parts.filter((part) => part.startsWith('item'));
      for (const part of parts) {
        const along = Math.max(0, kinds.indexOf(part)) - Math.max(0, kinds.length - 1) / 2;
        batch.place(
          view.level,
          part,
          new Matrix4().makeTranslation(along * model.bounds.radius * 1.2, 0, 0),
        );
      }
    }
    batch.end();
    if (motion && view.seat) {
      const pose =
        flow === 'one-by-one'
          ? motion.seatPose(0, seconds.current % length, { run: 0, clock: time })
          : motion.seatPose(query.sitIn, time, { run: 0, cars, clock: time });
      const eye = pose.stance === 'walk' ? 1.6 : 0.78 + (1 - (pose.seated ?? 1)) * 0.41;
      const up = new Vector3().copy(pose.up);
      camera.position.copy(pose.position).addScaledVector(up, eye);
      camera.quaternion.copy(
        new Quaternion().setFromRotationMatrix(
          new Matrix4().lookAt(new Vector3(), new Vector3().copy(pose.forward), up),
        ),
      );
      // Shows that are above their audience tilt the view, as they do in the park.
      camera.rotateX(pose.gaze ?? 0);
      camera.fov = 68;
    } else {
      camera.fov = 45;
      controls.current?.update();
    }
    camera.updateProjectionMatrix();
    const { gl, scene } = frame;
    const isIn = ride !== undefined && isInsideModel(ride, camera.position);
    mirrors.render(gl, scene, camera, isIn ? room : undefined, panels, (what) =>
      hideAllBut(scene, new Set(what === 'room' ? [batch, people.group] : [batch])),
    );
  });
  return (
    <>
      <primitive object={batch} />
      {track && <primitive object={track} />}
      <primitive object={people.group} />
    </>
  );
}
