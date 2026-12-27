import { Frustum, Group, Matrix4, Sphere, Vector3 } from 'three';
import type { PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import type { ParkSession } from '../../session/park-session.ts';
import { seatInView } from '../../session/riding.ts';
import { groundTiles, isAttraction } from '../../simulation/building/objects.ts';
import type { PlacedCoaster, PlacedObject } from '../../simulation/building/objects.ts';
import type { Ground as GroundShape } from '../../simulation/building/ground.ts';
import { landLevel, landLevelOf } from '../../simulation/building/land.ts';
import type { Land } from '../../simulation/building/land.ts';
import type { Zones } from '../../simulation/building/zones.ts';
import type { Paths } from '../../simulation/building/paths.ts';
import { darknessAt } from '../../simulation/daylight.ts';
import { productOf } from '../../simulation/carrying.ts';
import { STALLS, sceneryDefinition } from '../../simulation/content/catalogue.ts';
import { PLACES } from '../../simulation/content/schema.ts';
import { LEVEL_HEIGHT, TILE, tileKey, tileMiddle } from '../../simulation/grid.ts';
import { EVENTS } from '../../simulation/seasons.ts';
import { wayOf } from '../../simulation/rides/way.ts';
import { INSIDE, RIDING, SITTING, VISITOR, VISITOR_FIELDS } from '../../simulation/snapshot.ts';
import type { Snapshot } from '../../simulation/snapshot.ts';
import type { Vector } from '../../simulation/vector.ts';
import { batteriesOf, batteryMiddle } from '../../simulation/fireworks.ts';
import { selectedObject, useGame } from '../../stores/game.ts';
import type { Selection } from '../../stores/game.ts';
import { isMotionReduced, useSettings } from '../../stores/settings.ts';
import { conditions } from '../conditions.ts';
import { followGraphics } from '../quality.ts';
import { Mirrors, hideAllBut } from '../mirrors.ts';
import { paintLamps, surroundings } from '../night.ts';
import type { PlaybackView } from '../../worker/playback.ts';
import { People } from '../people/people.ts';
import type { Eye } from '../people/people.ts';
import { seated } from '../people/seated.ts';
import { Timbers } from '../track/timbers.ts';
import { TrackView } from '../track/track-view.ts';
import { WayView } from '../track/way-view.ts';
import { Ground } from './ground.ts';
import { interiorAt, interiorOf, isWithin } from './interiors.ts';
import type { Interior } from './interiors.ts';
import { Markers } from './markers.ts';
import type { MarkedTile } from './markers.ts';
import { ParkModels } from './models.ts';
import { FireworksView } from './fireworks.ts';
import type { Battery } from './fireworks.ts';
import { Rain } from './rain.ts';
import { SeasonView } from './season-view.ts';
import { Snowfall } from './snowfall.ts';

const NO_PATHS: Paths = {};
const NO_LAND: Land = {};
const NO_ZONES: Zones = {};
const NO_TILES: readonly MarkedTile[] = [];
/** Height of a bench's seat. */
const BENCH = 0.46;
/** Places above the camera to look for the roof of a tunnel, in metres. */
const ROOF = [0.5, 1, 1.5, 2, 2.5, 3];
/** Real seconds for clouds to gather or clear, whatever the park's speed. */
const WEATHER_CHANGES = 2.5;
/** Real seconds for a makeover to come or go. */
const MAKEOVER = 3;
/** How hard it snows at Christmas in dry weather, and in wet. */
const SNOWS = { dry: 0.45, wet: 1 } as const;
const NO_BATTERIES: readonly Battery[] = [];
/** Seconds for the light to change on going in or out of a building. */
const GETS_DARK_IN = 0.5;
/** The Avatar is not drawn when the camera is nearer to it than this, in metres. */
const TOO_CLOSE = 0.7;
const OVERCAST = { sunny: 0, cloudy: 0.55, rainy: 1 } as const;
const PRODUCT_MODELS = STALLS.map(({ product }) => product.model);
const modelIn = (field: number) => (field > 0 ? PRODUCT_MODELS[field - 1] : undefined);

const isOnTopOf = ({ position }: PerspectiveCamera, { avatar, riding }: ParkSession): boolean =>
  !riding && Math.hypot(position.x - avatar.x, position.z - avatar.z) < TOO_CLOSE;

/** Everything in the 3D view. It is moved on by hand, once for each frame, for speed. */
export class World extends Group {
  readonly people = new People();
  /** The Avatar, for mirrors only, while the Player looks through its eyes. */
  readonly #reflected = new People();
  readonly #mirrors = new Mirrors();
  readonly #ground = new Ground();
  readonly #models = new ParkModels();
  readonly #preview = new ParkModels();
  readonly #markers = new Markers();
  readonly #tracks = new Map<number, { view: TrackView | WayView; version: number }>();
  readonly #bases = new Group();
  readonly #eye = new WorldEye();
  readonly #rain = new Rain();
  readonly #snowfall = new Snowfall();
  readonly #season = new SeasonView();
  readonly #fireworks = new FireworksView();
  #basesFor: readonly PlacedObject[] | undefined;
  #marked: { selection: Selection | undefined; staff: unknown; layout: unknown } | undefined;
  #markedTiles: readonly MarkedTile[] = NO_TILES;

  constructor() {
    super();
    this.add(
      this.#ground,
      this.#models,
      this.#preview,
      this.#markers,
      this.#bases,
      this.people.group,
      this.#reflected.group,
      this.#rain,
      this.#snowfall,
      this.#season,
      this.#fireworks,
    );
    this.#reflected.group.visible = false;
  }

  /** Draws whatever the mirrors show. It runs after everything has moved for this frame. */
  reflect(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera): void {
    const hall = this.#hall;
    this.#mirrors.render(renderer, scene, camera, this.#inside, hall?.panels ?? [], (what) => {
      if (!hall) return () => undefined;
      const people = what === 'room' ? [this.people.group, this.#reflected.group] : [];
      const restore = hideAllBut(scene, new Set([hall.batch, ...people]));
      this.#reflected.group.visible = what === 'room';
      return () => {
        restore();
        this.#reflected.group.visible = false;
      };
    });
  }

  /** `screenHeight` is in pixels, and sets the size of anything drawn as points. */
  update(
    session: ParkSession,
    camera: PerspectiveCamera,
    seconds: number,
    screenHeight = 720,
    /** True for a picture of the Avatar on a Ride, which must show it. */
    isPortrait = false,
  ): void {
    followGraphics();
    const { layout, view, ground } = session;
    const { view: playing, photo, selection, editing, rideCamera, tool } = useGame.getState();
    // Nothing that helps with building belongs in a picture.
    const mode = photo ? 'explore' : playing;
    const objects = layout?.objects ?? [];
    const paths = layout?.paths ?? NO_PATHS;
    const version = layout?.version ?? 0;
    const eye = this.#eye;
    eye.from(camera);
    const activity = view?.snapshot.avatar;
    const ridden =
      activity?.status === 'riding' && mode === 'explore' ? activity.attraction : undefined;
    const isStill = isMotionReduced(useSettings.getState());

    this.#followSky(view?.step ?? 0, view?.snapshot, seconds);
    // The building over a Coaster is lifted off while the Player works on what is inside it.
    const opened = mode === 'build' ? (editing ?? selectedObject({ selection })) : undefined;
    this.#opened = opened;
    const found = interiorAt(objects, camera.position);
    const interior = found?.id === opened ? undefined : found;
    this.#inside = interior;
    const building = interior && objects.find(({ id }) => id === interior.id);
    this.#hall = building && this.#models.mirrorsIn(building);
    // Mirrors show what is behind the Player, but in a hall of them there is no seeing out.
    eye.hall = this.#hall && interior;
    // Eyes take a moment to get used to the dark, and nothing may flash.
    const wanted = interior ? 1 : 0;
    const step = seconds / GETS_DARK_IN;
    conditions.indoors += Math.min(step, Math.max(-step, wanted - conditions.indoors));
    if (interior) conditions.brightness = interior.brightness;
    surroundings.uDark.value = Math.max(conditions.darkness, conditions.indoors);
    paintLamps(objects);
    const zones = layout?.zones ?? NO_ZONES;
    this.#ground.update(
      paths,
      zones,
      ground,
      objects,
      version,
      isStill ? 0 : seconds,
      layout?.plots,
    );
    if (ground) this.#updateTracks(objects, paths, ground, version);
    this.#models.showSheds(opened === undefined);
    for (const [id, { view: track }] of this.#tracks) {
      if (!(track instanceof TrackView)) continue;
      track.update(isStill ? 0 : seconds, view?.train(id, 1e9));
      track.showShed(id !== opened);
    }
    this.#updateBases(objects, layout?.land ?? NO_LAND);
    const footing = ground && { paths, ground };
    this.#season.update(view?.snapshot.event, layout, version);
    this.#models.dress(this.#season.ornaments);
    this.#models.update(objects, view, eye, seconds, ridden, footing, interior?.id);

    const isBuilding = mode === 'build';
    this.#markers.visible = this.#preview.visible = isBuilding;
    if (isBuilding) {
      const { ghost } = session.build;
      const marked = this.#tilesOf(selection, layout, view?.snapshot);
      this.#markers.update(ghost, marked, layout?.land ?? NO_LAND, objects);
      this.#markers.showZones(zones, layout?.land ?? NO_LAND, tool.kind === 'zone');
      this.#markers.pointAt(this.#selectedPerson(selection, session));
      const broken = view?.snapshot.attractions.filter(({ phase }) => phase === 'broken') ?? [];
      this.#markers.showBroken(
        objects.filter(({ id }) => broken.some((attraction) => attraction.id === id)),
      );
      // For a Ride that is chosen, on its way, or still to be joined to a path.
      const isWanted = ({ id }: PlacedObject) =>
        (selection?.kind === 'object' && selection.id === id) ||
        (layout?.warnings[id]?.length ?? 0) > 0;
      this.#markers.showDoorways(
        [...(ghost?.objects ?? []), ...objects.filter(isWanted)].filter(isAttraction),
      );
      this.#preview.update(ghost?.objects ?? [], undefined, eye, seconds, undefined, footing);
    }

    // Falling rain is a lot of movement, so without it the sky and wet ground tell the story.
    const { x, y, z } = camera.position;
    const isSheltered = ROOF.some((above) => ground?.isBuried({ x, y: y + above, z }, 0));
    const falling = isStill || isSheltered || interior ? 0 : conditions.rain;
    const size = isBuilding ? Math.max(24, session.build.camera.now.distance * 1.2) : 24;
    const centre = this.#rainCentre.set(0, 0, -size * 0.45).applyQuaternion(camera.quaternion);
    centre.add(camera.position);
    // At Christmas it snows instead.
    const snowing = conditions.christmas;
    const isOutside = !isStill && !isSheltered && !interior;
    const flakes = SNOWS.dry + (SNOWS.wet - SNOWS.dry) * conditions.rain;
    this.#rain.update(centre, size, falling * (1 - snowing), conditions.darkness, seconds);
    this.#snowfall.update(
      centre,
      size,
      isOutside ? snowing * flakes : 0,
      conditions.darkness,
      seconds,
      screenHeight,
    );
    const showing = view?.snapshot.fireworks.showing ? this.#batteriesIn(objects) : NO_BATTERIES;
    const isPaused = view?.snapshot.speed === 'paused';
    this.#fireworks.update(showing, isPaused ? 0 : seconds, isStill, screenHeight);
    // Nobody indoors can see the sky.
    if (interior) this.#fireworks.visible = false;

    this.people.begin(seconds, isStill);
    if (view) {
      this.#drawVisitors(session, eye, seconds);
      this.#drawStaff(view, eye, seconds);
      // In a small room the camera may have to come so close that it would be inside the Avatar.
      const isHidden =
        ridden !== undefined &&
        !isPortrait &&
        !photo &&
        (rideCamera === 'first-person' || isOnTopOf(camera, session));
      if (!isHidden) this.#drawAvatar(session, eye, seconds, mode === 'explore', isStill);
      this.#reflected.begin(seconds);
      if (isHidden && this.#hall) {
        this.#drawAvatar(session, eye, seconds, true, isStill, this.#reflected);
      }
      this.#reflected.end();
    }
    this.people.end();
  }

  readonly #rainCentre = new Vector3();

  #batteriesIn(objects: readonly PlacedObject[]): readonly Battery[] {
    if (this.#batteriesFor !== objects) {
      this.#batteriesFor = objects;
      this.#batteries = batteriesOf({ objects }).map((battery) => ({
        position: batteryMiddle(battery),
        colours: sceneryDefinition(battery.definition).fireworks?.colours ?? [],
      }));
    }
    return this.#batteries;
  }
  #batteriesFor: readonly PlacedObject[] | undefined;
  #batteries: readonly Battery[] = NO_BATTERIES;

  /** Moves the time of day and the weather on. Everything that depends on them reads the result. */
  #followSky(step: number, snapshot: Snapshot | undefined, seconds: number): void {
    const kind = snapshot?.weather[0]?.kind ?? 'sunny';
    const hadSky = this.#hasSky;
    const share = hadSky ? Math.min(1, (seconds / WEATHER_CHANGES) * 1.5) : 1;
    this.#hasSky = snapshot !== undefined;
    conditions.step = step;
    conditions.darkness = darknessAt(step);
    conditions.overcast += (OVERCAST[kind] - conditions.overcast) * share;
    conditions.rain += ((kind === 'rainy' ? 1 : 0) - conditions.rain) * share;
    // A makeover comes and goes slowly, but a park that is opened in October is dressed already.
    const event = snapshot?.event;
    const part = hadSky ? Math.min(1, seconds / MAKEOVER) : 1;
    for (const each of EVENTS) {
      const goal = each === event ? 1 : 0;
      conditions[each] += Math.min(part, Math.max(-part, goal - conditions[each]));
    }
    surroundings.uAutumn.value = conditions.halloween;
    surroundings.uSnow.value = conditions.christmas;
    surroundings.uDark.value = conditions.darkness;
    surroundings.uWet.value = conditions.rain * (1 - conditions.christmas);
  }
  #hasSky = false;
  /** The object that is chosen in the build view. */
  #opened: number | undefined;
  /** The building that the camera is in. */
  #inside: Interior | undefined;
  /** Its mirrors, if it has any. */
  #hall: ReturnType<ParkModels['mirrorsIn']>;

  /** The tiles to mark: those under the selected object, or the area of the selected staff. */
  #tilesOf(
    selection: Selection | undefined,
    layout: ParkSession['layout'],
    snapshot: Snapshot | undefined,
  ): readonly MarkedTile[] {
    const area =
      selection?.kind === 'staff'
        ? snapshot?.staff.find(({ id }) => id === selection.id)?.area
        : undefined;
    const staff = JSON.stringify(area);
    const before = this.#marked;
    if (before?.selection === selection && before?.staff === staff && before?.layout === layout) {
      return this.#markedTiles;
    }
    this.#marked = { selection, staff, layout };
    const land = layout?.land ?? NO_LAND;
    if (area) {
      const { from, to } = area;
      const wide = to.x - from.x + 1;
      this.#markedTiles = Array.from({ length: wide * (to.z - from.z + 1) }, (_, index) => {
        const tile = { x: from.x + (index % wide), z: from.z + Math.floor(index / wide) };
        return { tile, level: landLevel(land, tile) };
      });
      return this.#markedTiles;
    }
    const object = layout?.objects.find(({ id }) => id === selectedObject({ selection }));
    if (!object) return (this.#markedTiles = NO_TILES);
    const tiles = groundTiles(object);
    this.#markedTiles = (tiles.length > 0 ? tiles : [object]).map((tile) => ({
      tile,
      level: object.level,
    }));
    return this.#markedTiles;
  }

  #selectedPerson(selection: Selection | undefined, { view }: ParkSession): Vector | undefined {
    if (!view || !selection || selection.kind === 'object') return undefined;
    if (selection.kind === 'staff') {
      return view.snapshot.staff.find(({ id }) => id === selection.id);
    }
    for (let index = 0; index < view.visitorCount; index++) {
      const at = index * VISITOR_FIELDS;
      if (view.visitors[at + VISITOR.id] !== selection.id) continue;
      const [x, y, z] = [VISITOR.x, VISITOR.y, VISITOR.z].map((field) => view.visitors[at + field]);
      return { x: x as number, y: y as number, z: z as number };
    }
    return undefined;
  }

  override dispose(): void {
    this.people.dispose();
    this.#reflected.dispose();
    this.#mirrors.dispose();
    this.#ground.dispose();
    this.#models.dispose();
    this.#preview.dispose();
    this.#markers.dispose();
    this.#rain.free();
    this.#snowfall.free();
    this.#season.free();
    this.#fireworks.free();
    for (const { view } of this.#tracks.values()) view.dispose();
  }

  #drawVisitors({ view, layout }: ParkSession, eye: Eye, seconds: number): void {
    if (!view) return;
    const { visitors, visitorCount, snapshot } = view;
    for (let index = 0; index < visitorCount; index++) {
      const at = index * VISITOR_FIELDS;
      const field = (name: keyof typeof VISITOR) => visitors[at + VISITOR[name]] as number;
      const activity = field('activity');
      // Riders are drawn below, in their seats.
      if (activity === RIDING || activity === INSIDE) continue;
      const isSitting = activity === SITTING;
      this.people.add(
        {
          id: field('id'),
          position: { x: field('x'), y: field('y') + (isSitting ? BENCH : 0), z: field('z') },
          heading: field('heading'),
          stance: isSitting ? 'sit' : 'walk',
          walked: field('walked'),
          items: {
            hand: modelIn(field('item')),
            arm: modelIn(field('arm')),
            head: modelIn(field('head')),
            balloon: modelIn(field('balloon')),
          },
        },
        seconds,
        eye,
      );
    }
    // Riders are placed by the same motion that moves their seats, so they never slip.
    for (const { id, riders } of snapshot.attractions) {
      if (riders.length === 0) continue;
      const object = layout?.objects.find((other) => other.id === id);
      if (!object) continue;
      for (const { who, seat, since } of riders) {
        const pose = who === 0 ? undefined : seatInView(view, object, seat, since);
        // Nobody outside can see the people in a building.
        const room = id === this.#opened ? null : interiorOf(object);
        if (pose && room && room.id !== this.#inside?.id && isWithin(room, pose.position)) continue;
        if (pose) this.people.add(seated(who, pose), seconds, eye);
      }
    }
  }

  #drawStaff({ snapshot }: PlaybackView, eye: Eye, seconds: number): void {
    for (const { id, role, act, x, y, z, heading, walked } of snapshot.staff) {
      this.people.add(
        { id, position: { x, y, z }, heading, stance: 'walk', walked, role, act },
        seconds,
        eye,
      );
    }
  }

  #drawAvatar(
    session: ParkSession,
    eye: Eye,
    seconds: number,
    fullDetail: boolean,
    isStill: boolean,
    people = this.people,
  ): void {
    const { avatar, riding, view } = session;
    if (riding) {
      people.add(seated(0, riding), seconds, eye, fullDetail);
      return;
    }
    // Everything is put away during a Ride, and that includes the ones that are walked round.
    const carried = view?.snapshot.avatar.status === 'riding' ? {} : view?.snapshot.avatarItems;
    const items = Object.fromEntries(
      PLACES.map((place) => {
        const item = carried?.[place];
        return [place, item && productOf(item.product).model];
      }),
    );
    const { hand } = carried ?? {};
    const food = hand && productOf(hand.product);
    people.add(
      {
        id: 0,
        position: avatar,
        heading: avatar.facing,
        stance: 'walk',
        walked: avatar.walked,
        items,
        bite: isStill ? 0 : session.bite,
        // A cup stays the same size, however much has gone from it.
        left: food?.kind === 'food' ? (hand?.bites ?? 0) / food.bites : undefined,
      },
      seconds,
      eye,
      fullDetail,
    );
  }

  #updateTracks(
    objects: readonly PlacedObject[],
    paths: Paths,
    ground: GroundShape,
    version: number,
  ): void {
    const tracked = objects.filter((object) => object.kind === 'coaster' || wayOf(object));
    for (const [id, { view }] of this.#tracks) {
      if (tracked.some((object) => object.id === id)) continue;
      this.#dropTrack(id, view);
    }
    for (const object of tracked) {
      const known = this.#tracks.get(object.id);
      // Supports step round paths and other objects, so any building can move them.
      if (known?.version === version) continue;
      if (known) this.#dropTrack(object.id, known.view);
      const way = wayOf(object);
      const view = way
        ? new WayView(way, { objects, paths, ground, own: object })
        : new TrackView(object as PlacedCoaster, { objects, paths, ground });
      this.#tracks.set(object.id, { view, version });
      this.add(view);
    }
  }

  #dropTrack(id: number, view: TrackView | WayView): void {
    this.remove(view);
    view.dispose();
    this.#tracks.delete(id);
  }

  /** A timber base under everything that stands above the ground. */
  #updateBases(objects: readonly PlacedObject[], land: Land): void {
    if (this.#basesFor === objects) return;
    this.#basesFor = objects;
    this.#bases.clear();
    const timbers = new Timbers();
    for (const object of objects) {
      for (const tile of groundTiles(object)) {
        const ground = landLevelOf(land, tileKey(tile));
        const { x, z } = tileMiddle(tile);
        for (let course = 0; course < (object.level - ground) * 2; course++) {
          const y = ground * LEVEL_HEIGHT + ((course + 0.5) * LEVEL_HEIGHT) / 2;
          timbers.bar(
            { x: x - TILE / 2, y, z },
            { x: x + TILE / 2, y, z },
            TILE - 0.02,
            LEVEL_HEIGHT / 2 - 0.02,
            '#8d6236',
          );
        }
      }
    }
    this.#bases.add(timbers.build('wood'));
  }
}

class WorldEye implements Eye {
  /** In a hall of mirrors, everything in the hall can be seen, and nothing outside it. */
  hall: Interior | undefined;
  readonly position = new Vector3();
  fieldOfView = 60;
  readonly #frustum = new Frustum();
  readonly #matrix = new Matrix4();
  readonly #sphere = new Sphere();

  from(camera: PerspectiveCamera): this {
    camera.updateMatrixWorld();
    this.position.copy(camera.position);
    this.fieldOfView = camera.fov;
    this.#matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    this.#frustum.setFromProjectionMatrix(this.#matrix);
    return this;
  }

  canSee(x: number, y: number, z: number, radius: number): boolean {
    if (this.hall) return isWithin(this.hall, { x, y, z });
    this.#sphere.center.set(x, y, z);
    this.#sphere.radius = radius;
    return this.#frustum.intersectsSphere(this.#sphere);
  }
}
