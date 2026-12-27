import {
  ACESFilmicToneMapping,
  Box3,
  DirectionalLight,
  Fog,
  Group,
  HemisphereLight,
  Matrix4,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';
import type { InstancedMesh, Object3D } from 'three';
import { PICTURE } from '../../pictures.ts';
import type { Subject } from '../../pictures.ts';
import { seatInView } from '../../session/riding.ts';
import { Ground as GroundShape } from '../../simulation/building/ground.ts';
import type { PlacedCoaster, PlacedObject, PlacedRide } from '../../simulation/building/objects.ts';
import { STEPS_PER_SECOND } from '../../simulation/calendar.ts';
import { circuitOf } from '../../simulation/coaster/validation.ts';
import { LEVEL_HEIGHT, PARK_EDGE, TILE } from '../../simulation/grid.ts';
import { nextRandom } from '../../simulation/random.ts';
import { carTimes } from '../../simulation/rides/engine.ts';
import type { DrivenCar } from '../../simulation/rides/engine.ts';
import { motionFor } from '../../simulation/rides/placed.ts';
import { wayOf } from '../../simulation/rides/way.ts';
import { seatsOn } from '../../simulation/rides/seats.ts';
import type { MotionView } from '../../worker/playback.ts';
import { surroundings } from '../night.ts';
import { People } from '../people/people.ts';
import type { Eye } from '../people/people.ts';
import { seated } from '../people/seated.ts';
import { Ground } from '../park/ground.ts';
import { interiorOf, isWithin } from '../park/interiors.ts';
import { ParkModels } from '../park/models.ts';
import { HORIZON, LIGHT, SUN, skyReflections } from '../sky.ts';
import { TrackView } from '../track/track-view.ts';
import { WayView } from '../track/way-view.ts';
import { TABLE, earth, freeEarth } from './earth.ts';
import { setFor } from './sets.ts';
import type { StudioSet } from './sets.ts';

/** Drawn at this many times the size and then made smaller, which smooths every edge. */
const SHARPER = 2;
/** The longest wait for the models of one picture, in milliseconds. */
const PATIENCE = 60_000;
/** The share of the picture that is left empty round the thing in it. */
const MARGIN = 0.07;

/** The camera sees everything, and always from close up. The gate and the far fence are left out. */
class StudioEye implements Eye {
  readonly position = new Vector3();
  readonly fieldOfView = 90;
  canSee(_x: number, _y: number, z: number): boolean {
    return z < PARK_EDGE - TILE;
  }
}

/** Cars that are steered, once they have had time to spread out. */
function drivenCars(ride: PlacedRide, seconds: number): readonly DrivenCar[] | null {
  const { drive, seats } = motionFor(ride);
  if (!drive) return null;
  const taken = Array.from({ length: seats }, (_, seat) => seat);
  let [cars, random] = [drive.begin(), 7];
  for (let step = 1; step <= seconds * STEPS_PER_SECOND; step++) {
    cars = drive.step(cars, step / STEPS_PER_SECOND, undefined, taken, () => {
      const { value, state } = nextRandom(random);
      random = state;
      return value;
    });
  }
  return cars;
}

/** A busy moment in the life of a Ride: it is moving, with somebody in most of its seats. */
function inMotion(object: PlacedObject | undefined): MotionView | undefined {
  if (object?.kind === 'coaster') {
    const track = circuitOf(object);
    const riders = Array.from({ length: seatsOn(object) }, (_, seat) => ({
      who: 11 + seat * 7,
      seat,
      since: 0,
    }));
    return still({ id: object.id, riders: track ? riders : [] }, 0, null, showingOff(object));
  }
  if (object?.kind !== 'ride') return undefined;
  const motion = motionFor(object);
  const { flow, interval, duration, seats } = motion;
  const clock = flow === 'by-car' ? interval * motion.cars * 1.37 : duration * 0.46;
  const trips =
    flow === 'by-car'
      ? carTimes(clock, motion)
      : flow === 'one-by-one'
        ? Array.from({ length: seats }, (_, run) => ({ run, seconds: duration - run * interval }))
        : [{ run: 0, seconds: clock }];
  const now = flow === 'one-by-one' ? duration : clock;
  const riders = trips.flatMap(({ run, seconds }, trip) =>
    seconds < 0 || seconds > motion.runTime(run)
      ? []
      : Array.from({ length: flow === 'one-by-one' ? 1 : seats }, (_, seat) => ({
          who: 11 + (trip * seats + seat) * 7,
          seat: flow === 'one-by-one' ? trip : seat,
          since: (now - seconds) * STEPS_PER_SECOND,
        })),
  );
  return still({ id: object.id, riders }, now, drivenCars(object, Math.min(now, 12)));
}

const still = (
  attraction: MotionView['snapshot']['attractions'][number],
  now: number,
  cars: readonly DrivenCar[] | null,
  distance = 0,
): MotionView => ({
  snapshot: { litter: {}, attractions: [attraction] },
  rideSeconds: () => now,
  riderSeconds: (since) => now - since / STEPS_PER_SECOND,
  rideBegan: () => 0,
  steered: () => ({ lever: null, cars }),
  train: () => ({ distance, speed: 0 }),
});

/** Where a train looks its best: over the top of the highest hill, and starting down it. */
function showingOff(coaster: PlacedCoaster): number {
  const track = circuitOf(coaster);
  if (!track) return 0;
  let top = 0;
  track.frames.forEach(({ position }, index) => {
    if (position.y > (track.frames[top]?.position.y ?? 0) + 0.01) top = index;
  });
  return (top / track.frames.length) * track.length + 7;
}

const [point, matrix] = [new Vector3(), new Matrix4()];

/** Every corner of what is drawn, or enough of them, as places in the park. */
function cornersOf(root: Object3D): Vector3[] {
  const corners: Vector3[] = [];
  root.updateMatrixWorld(true);
  root.traverse((child) => {
    const mesh = child as InstancedMesh;
    if (!mesh.isMesh || mesh.name === TABLE) return;
    const positions = mesh.geometry.getAttribute('position');
    const copies = mesh.isInstancedMesh ? mesh.count : 1;
    const step = Math.max(1, Math.floor((positions.count * copies) / 4_000));
    for (let copy = 0; copy < copies; copy++) {
      matrix.copy(mesh.matrixWorld);
      if (mesh.isInstancedMesh) {
        const own = new Matrix4();
        mesh.getMatrixAt(copy, own);
        matrix.multiply(own);
      }
      for (let index = copy % step; index < positions.count; index += step) {
        corners.push(point.fromBufferAttribute(positions, index).applyMatrix4(matrix).clone());
      }
    }
  });
  return corners;
}

/** Moves the camera until everything just fits, with the thing itself in the middle. */
function frame(camera: PerspectiveCamera, corners: readonly Vector3[], set: StudioSet): void {
  const { turn, tilt, or = [] } = set.camera;
  const some = corners.filter((_, index) => index % 40 === 0);
  const [best = turn] = [turn, ...or]
    .map((each) => ({ each, away: or.length > 0 ? standAt(camera, some, each, tilt) : 0 }))
    .sort((a, b) => a.away - b.away)
    .map(({ each }) => each);
  standAt(camera, corners, best, tilt);
}

/** Returns how far away the camera has to be. */
function standAt(
  camera: PerspectiveCamera,
  corners: readonly Vector3[],
  ...degrees: [turn: number, tilt: number]
): number {
  const [turn, tilt] = degrees.map((each) => (each * Math.PI) / 180);
  const away = new Vector3(
    Math.sin(turn as number) * Math.cos(tilt as number),
    Math.sin(tilt as number),
    Math.cos(turn as number) * Math.cos(tilt as number),
  );
  const box = new Box3().setFromPoints([...corners]);
  const target = box.getCenter(new Vector3());
  let distance = box.getSize(new Vector3()).length() * 2;
  const place = () => {
    camera.position.copy(target).addScaledVector(away, distance);
    camera.lookAt(target);
    camera.updateMatrixWorld(true);
  };
  const [right, up] = [new Vector3(), new Vector3()];
  for (let round = 0; round < 12; round++) {
    place();
    const seen = new Box3().setFromPoints(corners.map((corner) => corner.clone().project(camera)));
    const half = distance * Math.tan((camera.fov * Math.PI) / 360);
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    up.setFromMatrixColumn(camera.matrixWorld, 1);
    target.addScaledVector(right, ((seen.min.x + seen.max.x) / 2) * half * camera.aspect);
    target.addScaledVector(up, ((seen.min.y + seen.max.y) / 2) * half);
    const size = Math.max(seen.max.x - seen.min.x, seen.max.y - seen.min.y) / 2;
    distance *= size / (1 - MARGIN * 2);
  }
  place();
  return distance;
}

/**
 * Photographs the things in the menus. It draws them with the models, materials and light of the
 * game, so a picture always shows just what the Player will get.
 */
export class Studio {
  readonly #renderer: WebGLRenderer;
  readonly #scene = new Scene();
  readonly #camera = new PerspectiveCamera(24, PICTURE.width / PICTURE.height, 0.1, 1500);
  readonly #sun = new DirectionalLight(LIGHT.sun, 3.1);
  readonly #ground = new Ground();
  readonly #models = new ParkModels();
  readonly #people = new People();
  readonly #eye = new StudioEye();
  readonly #extras = new Group();
  readonly #sky;
  #version = 0;

  constructor() {
    const renderer = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    this.#renderer = renderer;
    renderer.setSize(PICTURE.width * SHARPER, PICTURE.height * SHARPER, false);
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    this.#sky = skyReflections(renderer);
    this.#scene.environment = this.#sky.texture;
    this.#scene.environmentIntensity = 0.85;
    this.#scene.background = LIGHT.haze;
    this.#ground.boundary.visible = false;
    const { shadow } = this.#sun;
    this.#sun.castShadow = true;
    shadow.mapSize.set(4096, 4096);
    shadow.bias = -0.00025;
    shadow.normalBias = 0.035;
    this.#scene.add(
      this.#ground,
      this.#models,
      this.#people.group,
      this.#extras,
      this.#sun,
      this.#sun.target,
      new HemisphereLight(LIGHT.sky, LIGHT.grass, 0.55),
    );
  }

  /** Returns the finished picture. It fails if a model cannot be loaded in time. */
  async photograph(subject: Subject): Promise<HTMLCanvasElement> {
    const set = setFor(subject);
    const shape = new GroundShape(set.land, set.objects, set.paths);
    this.#version++;
    this.#ground.update(set.paths, set.zones, shape, set.objects, this.#version, 0);
    this.#clear();
    for (const object of set.objects) {
      const way = wayOf(object);
      const around = { objects: set.objects, paths: set.paths, ground: shape };
      if (way) this.#extras.add(new WayView(way, { ...around, own: object }));
      else if (object.kind === 'coaster') this.#extras.add(new TrackView(object, around));
    }
    this.#ground.visible = set.earth === undefined;
    if (set.earth) this.#extras.add(earth(set.earth, (set.camera.turn * Math.PI) / 180));

    const view = inMotion(set.star);
    const until = performance.now() + PATIENCE;
    // Models arrive one after another, and a train asks for its people only when it is there.
    while (!this.#pose(set, view, shape)) {
      if (performance.now() > until) throw new Error('The models took too long to load.');
      await new Promise((done) => setTimeout(done, 40));
    }
    this.#aim(set);
    return this.#expose();
  }

  dispose(): void {
    this.#clear();
    this.#ground.dispose();
    this.#models.dispose();
    this.#people.dispose();
    this.#sky.dispose();
    this.#renderer.dispose();
    this.#renderer.forceContextLoss();
  }

  /** Puts everything in its place. Returns false while a model is still on its way. */
  #pose(set: StudioSet, view: MotionView | undefined, ground: GroundShape): boolean {
    const { objects, paths } = set;
    // A long time each frame, so that nothing is caught fading from one level to the next.
    this.#models.update(objects, view, this.#eye, 10, undefined, { paths, ground });
    this.#people.begin(0.4, true);
    for (const person of set.people ?? []) this.#people.add(person, 10, this.#eye, true);
    for (const { id, riders } of view?.snapshot.attractions ?? []) {
      const object = objects.find((other) => other.id === id);
      if (!object || !view) continue;
      const room = interiorOf(object);
      for (const { who, seat, since } of riders) {
        const pose = seatInView(view, object, seat, since);
        if (!pose || (room && isWithin(room, pose.position))) continue;
        this.#people.add(seated(who, pose), 10, this.#eye, true);
      }
    }
    this.#people.end();
    return this.#models.isComplete && this.#people.isComplete;
  }

  #aim(set: StudioSet): void {
    let corners: Vector3[];
    if (set.reach === undefined) {
      corners = [this.#models, this.#people.group, this.#extras].flatMap(cornersOf);
    } else {
      const { reach } = set;
      corners = [-1, 1].flatMap((x) =>
        [-1, 1].map(
          (z) => new Vector3(TILE / 2 + x * reach, z < 0 ? 3 : 0, TILE / 2 + z * reach * 0.6),
        ),
      );
    }
    frame(this.#camera, corners, set);

    // Just enough shadow for what is in the picture, so that its edges are crisp.
    const box = new Box3().setFromPoints(corners);
    const middle = box.getCenter(new Vector3());
    const reach = box.getSize(new Vector3()).length() * 0.8 + LEVEL_HEIGHT;
    this.#sun.target.position.copy(middle);
    this.#sun.position.copy(middle).addScaledVector(SUN, reach * 3);
    Object.assign(this.#sun.shadow.camera, {
      left: -reach,
      right: reach,
      top: reach,
      bottom: -reach,
      near: 0.1,
      far: reach * 6,
    });
    this.#sun.shadow.camera.updateProjectionMatrix();
    const away = this.#camera.position.distanceTo(middle);
    this.#scene.fog = new Fog(HORIZON, away + reach * 1.5, away + reach * 9 + 60);
  }

  #expose(): HTMLCanvasElement {
    // The park may be dark or wet while its Player looks at a menu.
    const { uDark, uWet } = surroundings;
    const before = [uDark.value, uWet.value] as const;
    [uDark.value, uWet.value] = [0, 0];
    this.#renderer.render(this.#scene, this.#camera);
    [uDark.value, uWet.value] = before;
    const picture = document.createElement('canvas');
    picture.width = PICTURE.width;
    picture.height = PICTURE.height;
    const context = picture.getContext('2d');
    if (!context) throw new Error('This browser cannot make a picture.');
    context.imageSmoothingQuality = 'high';
    context.drawImage(this.#renderer.domElement, 0, 0, PICTURE.width, PICTURE.height);
    return picture;
  }

  #clear(): void {
    for (const child of [...this.#extras.children]) {
      if (child instanceof TrackView || child instanceof WayView) child.dispose();
      else if (child instanceof Group) freeEarth(child);
      this.#extras.remove(child);
    }
  }
}
