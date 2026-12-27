import {
  MOST_AT_ONCE,
  PATH_COST,
  landCost,
  pathLevels,
  planMany,
  withPiece,
  withRoute,
} from '../simulation/commands.ts';
import {
  costOf,
  createObject,
  groundTiles,
  middleOf,
  nameOf,
  trackOf,
} from '../simulation/building/objects.ts';
import type { Buildable, PlacedCoaster, PlacedObject } from '../simulation/building/objects.ts';
import { isFence } from '../simulation/building/edges.ts';
import { facing } from '../simulation/building/ground.ts';
import {
  isWet,
  landLevel,
  NOT_YOURS,
  landLevelOf,
  setWater,
  shapeLand,
  withChanges,
} from '../simulation/building/land.ts';
import type { Land } from '../simulation/building/land.ts';
import { planCrossing } from '../simulation/building/crossing.ts';
import type { CrossingKind } from '../simulation/building/crossing.ts';
import { Occupancy } from '../simulation/building/occupancy.ts';
import { owns, parkBounds, plotCorner } from '../simulation/building/plots.ts';
import { zoneChanges } from '../simulation/building/zones.ts';
import { GATE_KEY } from '../simulation/building/paths.ts';
import { checkLand, checkPathTile, checkPlacement } from '../simulation/building/placement.ts';
import {
  facilityDefinition,
  rideDefinition,
  sceneryDefinition,
  stallDefinition,
  themeOf,
} from '../simulation/content/catalogue.ts';
import {
  GATE,
  LEVEL_HEIGHT,
  PARK_TILES,
  isInPark,
  localTile,
  tileKey,
  tileAt,
  tileMiddle,
  tileOf,
  tileWithin,
  turned,
  turnedSize,
} from '../simulation/grid.ts';
import type { Rotation, Size, Spot, Tile } from '../simulation/grid.ts';
import { moneyProblem } from '../simulation/money.ts';
import { lockReason, pieceId } from '../simulation/research.ts';
import { definitionFor } from '../simulation/rides/placed.ts';
import { wayOf } from '../simulation/rides/way.ts';
import type { LayoutSnapshot } from '../simulation/snapshot.ts';
import type { TrackFrame } from '../simulation/coaster/track.ts';
import type { Action } from '../input/actions.ts';
import { Gestures } from '../input/gestures.ts';
import type { ParkSession } from '../session/park-session.ts';
import { levelLimits, selectedObject, tell, useGame } from '../stores/game.ts';
import type { Selection, Tool } from '../stores/game.ts';
import { useInput } from '../stores/input.ts';
import { BuildCamera } from './camera.ts';
import { VISITOR, VISITOR_FIELDS, INSIDE, RIDING } from '../simulation/snapshot.ts';
import type { Vector } from '../simulation/vector.ts';
import {
  dragArea,
  dragLine,
  objectHit,
  objectUnder,
  pathUnder,
  personHit,
  pointOnLand,
  pointOnLevel,
  tileOfPoint,
} from './picking.ts';
import { facePath, fenceSpot, fencesAlong, snapDecoration, snapFence } from './snapping.ts';

/** What the 3D view shows of the thing being built. A new one is made for every change. */
export interface Ghost {
  /** The objects themselves, not yet in the park. */
  readonly objects: readonly PlacedObject[];
  /** The ground that the tiles lie on, which is new ground while the land is being shaped. */
  readonly land: Land;
  readonly tiles: readonly { readonly tile: Tile; readonly level: number; readonly ok: boolean }[];
  /** The next piece of track. */
  readonly track: readonly TrackFrame[];
  readonly ok: boolean;
}

const KEYS_PER_SECOND = { slide: 0.9, turn: 1.6, zoom: 900 } as const;
/** Pixels that the mouse can move during a click before it becomes a drag. */
const CLICK_SLACK = 5;
/** Fingers are less steady than a mouse. */
const TAP_SLACK = 12;

type Drag =
  { readonly kind: 'orbit' | 'pan' } | { readonly kind: 'line' } | { readonly kind: 'press' };

/** Small things that are placed in rows, by dragging. */
const isSmall = (item: Buildable): boolean => {
  if (item.kind !== 'scenery' && item.kind !== 'facility') return false;
  const { size } =
    item.kind === 'scenery'
      ? sceneryDefinition(item.definition)
      : facilityDefinition(item.definition);
  return size.width === 1 && size.depth === 1;
};

/** The track that a Ride would lay round the park, joined up at its ends. */
function loopOf(object: PlacedObject): readonly TrackFrame[] {
  const { frames = [] } = wayOf(object) ?? {};
  return [...frames, ...frames.slice(0, 1)];
}

const drawsLine = (tool: Tool): boolean =>
  ['path', 'crossing', 'erase', 'land', 'area', 'zone'].includes(tool.kind) ||
  (tool.kind === 'place' && isSmall(tool.item));

/**
 * Turns the mouse and keyboard into building. It checks every idea with the simulation's own rules
 * for an instant preview, and the Worker checks again before anything changes.
 */
export class BuildController {
  readonly camera = new BuildCamera({
    x: tileMiddle(GATE).x,
    z: tileMiddle(GATE).z - 26,
    yaw: 0.45,
    tilt: 0.72,
    distance: 58,
  });
  ghost: Ghost | undefined;
  /** The tile that the mouse or the arrow keys point to. */
  cursor: Tile = { x: GATE.x - 4, z: GATE.z - 9 };
  /** True once the Player has moved the cursor with the keyboard, which is when it is drawn. */
  isKeyboard = false;
  readonly #session: ParkSession;
  readonly #surface: HTMLElement;
  #drag: Drag | undefined;
  #moved = 0;
  /** Where the current line began, for a drag or the first press of Enter. */
  #lineFrom: Tile | undefined;
  /** True while Shift asks for a whole area of scenery instead of a row. */
  #isArea = false;
  #fenceTurn: Rotation | undefined;
  /** Exactly where the mouse meets the ground, which says which side of a tile it is nearer. */
  #point: { readonly x: number; readonly z: number } | undefined;
  #pointer: { across: number; up: number } | undefined;
  #occupancy:
    { layout: LayoutSnapshot; except: number | undefined; occupancy: Occupancy } | undefined;
  readonly #gestures = new Gestures();
  /** True from the second finger until every finger has gone, so that a pinch builds nothing. */
  #isPinching = false;
  readonly #stop: () => void;

  constructor(session: ParkSession, surface: HTMLElement) {
    this.#session = session;
    this.#surface = surface;
    const stopStore = useGame.subscribe((state, before) => {
      if (
        state.tool !== before.tool ||
        state.rotation !== before.rotation ||
        state.level !== before.level ||
        state.keepLevel !== before.keepLevel ||
        state.layout !== before.layout ||
        state.editing !== before.editing ||
        state.nextPiece !== before.nextPiece ||
        state.course !== before.course
      ) {
        if (state.tool !== before.tool) {
          this.#lineFrom = undefined;
          this.#bringIntoView();
        }
        if (state.layout) {
          this.camera.land = state.layout.land;
          this.camera.bounds = parkBounds(state.layout.plots);
        }
        this.refresh();
      }
    });
    const events = new AbortController();
    const { signal } = events;
    surface.addEventListener(
      'pointerdown',
      (event) => (event.pointerType === 'touch' ? this.#touch(event) : this.#press(event)),
      { signal },
    );
    surface.addEventListener(
      'pointermove',
      (event) => (event.pointerType === 'touch' ? this.#slideFinger(event) : this.#move(event)),
      { signal },
    );
    surface.addEventListener(
      'pointerup',
      (event) => (event.pointerType === 'touch' ? this.#lift(event) : this.#release(event)),
      { signal },
    );
    surface.addEventListener(
      'pointercancel',
      (event) => {
        this.#gestures.lift(event.pointerId);
        if (this.#gestures.count === 0) this.#isPinching = false;
        this.#cancelDrag();
      },
      { signal },
    );
    surface.addEventListener('contextmenu', (event) => event.preventDefault(), { signal });
    surface.addEventListener(
      'wheel',
      (event) => {
        if (!this.#isActive) return;
        event.preventDefault();
        // Some mice report lines instead of pixels.
        this.camera.zoom(event.deltaY * (event.deltaMode === 1 ? 33 : 1));
      },
      { signal, passive: false },
    );
    this.#stop = () => {
      stopStore();
      events.abort();
    };
  }

  dispose(): void {
    this.#stop();
  }

  get #isActive(): boolean {
    const { view, photo } = useGame.getState();
    return view === 'build' && !photo;
  }

  advance(seconds: number, held: ReadonlySet<Action>, isInstant: boolean): void {
    const isHeld = (action: Action) => (held.has(action) ? 1 : 0);
    const { distance } = this.camera.goal;
    const metres = Math.max(12, distance) * KEYS_PER_SECOND.slide * seconds;
    const [right, forward] = [isHeld('right') - isHeld('left'), isHeld('forward') - isHeld('back')];
    if (right || forward) this.camera.slide(right * metres, forward * metres);
    const spin = isHeld('turnRight') - isHeld('turnLeft');
    const tilt = isHeld('tiltUp') - isHeld('tiltDown');
    const pixels = (KEYS_PER_SECOND.turn * seconds) / 0.0052;
    if (spin || tilt) this.camera.orbit(spin * pixels, (tilt * pixels) / 2);
    const zoom = isHeld('zoomOut') - isHeld('zoomIn');
    if (zoom) this.camera.zoom(zoom * KEYS_PER_SECOND.zoom * seconds);
    this.camera.advance(seconds, isInstant);
    if (this.#pointer && !this.isKeyboard && !this.#drag) this.#pointAt();
  }

  /** Forgets a line that has been started, and keeps the tool. */
  cancelLine(): void {
    this.#cancelDrag();
  }

  /** Points at a place on the screen, for something that is dragged in from a panel. */
  aim(clientX: number, clientY: number): void {
    this.#useMouse();
    this.#follow({ clientX, clientY });
    this.#pointAt();
  }

  /** Builds whatever is shown where it is shown, for the button that touch has instead of a click. */
  confirm(): void {
    this.#act();
  }

  /** Turns and tilts the camera a little, for buttons on the screen. */
  nudge(right: number, up: number): void {
    this.camera.orbit((right * Math.PI) / 8 / 0.0052, (up * 0.18) / 0.0052);
  }

  /** Undo and redo, which are the same in every program and so cannot be changed. */
  shortcut(code: string, isShifted: boolean): boolean {
    if (code !== 'KeyZ' && code !== 'KeyY') return false;
    void this.#session.send({ type: code === 'KeyY' || isShifted ? 'redo' : 'undo' });
    return true;
  }

  /** Stops the line, the tool or the choice, whichever is newest. */
  cancel(): void {
    const { tool, editing } = useGame.getState();
    if (this.#lineFrom) {
      this.#lineFrom = undefined;
      this.refresh();
    } else if (tool.kind !== 'select') useGame.setState({ tool: { kind: 'select' } });
    else if (editing !== undefined) useGame.setState({ editing: undefined });
    else this.#session.select(undefined);
  }

  /** Does what one key asks for. Returns true if it meant something here. */
  key(action: Action, isShifted: boolean): boolean {
    const state = useGame.getState();
    const { tool, rotation, level, editing } = state;
    const selected = selectedObject(state);
    switch (action) {
      case 'cursorUp':
        this.#stepCursor(0, 1);
        return true;
      case 'cursorDown':
        this.#stepCursor(0, -1);
        return true;
      case 'cursorLeft':
        this.#stepCursor(-1, 0);
        return true;
      case 'cursorRight':
        this.#stepCursor(1, 0);
        return true;
      case 'act':
        this.#useKeyboard();
        if (isShifted && drawsLine(tool) && !this.#lineFrom) this.#beginLine();
        else this.#act();
        return true;
      case 'area':
        if (!drawsLine(tool)) return false;
        this.#useKeyboard();
        if (this.#lineFrom) this.#finishLine();
        else this.#beginLine(true);
        return true;
      case 'rotate':
        useGame.setState({ rotation: turned(rotation, isShifted ? -1 : 1) });
        return true;
      case 'higher':
        useGame.setState({ level: Math.min(levelLimits(tool).most, level + 1) });
        return true;
      case 'lower':
        useGame.setState({ level: Math.max(levelLimits(tool).least, level - 1) });
        return true;
      case 'finish':
        if (tool.kind !== 'route') return false;
        void this.finishRoute();
        return true;
      case 'move':
        if (selected !== undefined) this.beginMove(selected);
        return true;
      case 'remove':
        if (tool.kind === 'route') this.removeCorner();
        else if (editing !== undefined)
          void this.#session.send({ type: 'removePiece', id: editing });
        else if (selected !== undefined) void this.#session.deleteObject(selected);
        return true;
      default:
        return false;
    }
  }

  beginMove(id: number): void {
    const object = this.#session.object(id);
    if (!object) return;
    const { land = {} } = this.#session.layout ?? {};
    const level = Math.max(0, object.level - landLevel(land, object));
    const { rotation } = object;
    useGame.setState({ tool: { kind: 'move', id }, rotation, level, editing: undefined });
  }

  /** Starts to draw a new route for a Ride, from the one that it has now. */
  beginRoute(id: number): void {
    const ride = this.#session.object(id);
    if (ride?.kind !== 'ride') return;
    const { engine, motion } = definitionFor(ride);
    if (engine !== 'transport') return;
    useGame.setState({ tool: { kind: 'route', id }, course: motion.course, editing: undefined });
  }

  /** Puts another corner where the cursor is. It is checked once the route is finished. */
  #addCorner(id: number): void {
    const { course } = useGame.getState();
    const ride = this.#session.object(id);
    if (ride?.kind !== 'ride') return;
    const corner = tileWithin(ride, rideDefinition(ride.definition).size, this.cursor);
    const last = course.at(-1);
    if (last && last.x === corner.x && last.z === corner.z) return;
    useGame.setState({ course: [...course, corner] });
    this.#session.announce(`Corner ${course.length + 1} added.`);
  }

  removeCorner(): void {
    const { course } = useGame.getState();
    if (course.length === 0) return;
    useGame.setState({ course: course.slice(0, -1) });
    this.#session.announce(`Corner ${course.length} removed.`);
  }

  async finishRoute(): Promise<void> {
    const { tool, course } = useGame.getState();
    if (tool.kind !== 'route') return;
    const { id } = tool;
    if (!(await this.#session.send({ type: 'setRoute', id, course }))) return;
    useGame.setState({ tool: { kind: 'select' } });
    this.#session.select({ kind: 'object', id });
  }

  /** Moves the camera to an object, or to one place on its track. */
  show(id: number, metres?: number): void {
    const object = this.#session.object(id);
    if (!object) return;
    if (object.kind === 'coaster' && metres !== undefined) {
      const { frames, distances } = trackOf(object);
      const index = distances.findIndex((distance) => distance >= metres);
      const { x, z } = (frames[index < 0 ? frames.length - 1 : index] ?? (frames[0] as TrackFrame))
        .position;
      this.camera.lookAt(x, z, Math.min(this.camera.goal.distance, 34));
      return;
    }
    const { x, z } = middleOf(object);
    this.camera.lookAt(x, z);
  }

  /** Works out the preview again. */
  refresh(): void {
    const { layout, tool, live, editing, nextPiece } = useGame.getState();
    if (!layout) return;
    const { land } = layout;
    const afford = (pennies: number) => live && moneyProblem(live, pennies);
    const coaster = editing === undefined ? undefined : this.#session.object(editing);
    let idea: Idea = {};
    if (tool.kind === 'place' || tool.kind === 'move') {
      idea = this.#lineFrom ? this.#manyIdea(layout, tool) : this.#oneIdea(layout, tool);
    } else if (tool.kind === 'path') idea = this.#pathIdea(layout);
    else if (tool.kind === 'crossing') idea = this.#crossingIdea(layout, tool.over);
    else if (tool.kind === 'route') idea = this.#routeIdea(layout, tool.id);
    else if (tool.kind === 'land') idea = this.#landIdea(layout, tool.action);
    else if (tool.kind === 'zone') idea = this.#zoneIdea(layout, tool.theme);
    else if (tool.kind === 'avatar') idea = this.#avatarIdea(layout);
    else if (tool.kind === 'erase' || tool.kind === 'area') {
      const isArea = tool.kind === 'area';
      const tiles = this.#tiles(isArea).map((tile) => ({
        tile,
        level: layout.paths[tileKey(tile)]?.level ?? landLevel(land, tile),
        ok: isArea,
      }));
      idea = { ghost: { objects: [], land, tiles, track: [], ok: isArea } };
    } else if (coaster?.kind === 'coaster') {
      if (coaster.pieces.at(-1)?.kind !== 'close')
        idea = this.#nextPiece(layout, coaster, nextPiece);
    } else if (this.isKeyboard) {
      const level = layout.paths[tileKey(this.cursor)]?.level ?? landLevel(land, this.cursor);
      const tiles = [{ tile: this.cursor, level, ok: true }];
      idea = { ghost: { objects: [], land, tiles, track: [], ok: true } };
    }
    const { cost } = idea;
    const refusal = idea.refusal ?? (cost && cost > 0 ? afford(cost) : undefined);
    const { ghost } = idea;
    this.ghost =
      ghost?.ok && refusal
        ? { ...ghost, ok: false, tiles: ghost.tiles.map((each) => ({ ...each, ok: false })) }
        : ghost;
    const before = useGame.getState();
    if (before.refusal !== refusal || before.previewCost !== cost) {
      useGame.setState({ refusal, previewCost: cost });
    }
  }

  /** The tiles that the tool covers now. */
  #tiles(isArea: boolean): Tile[] {
    if (!this.#lineFrom) return [this.cursor];
    return isArea ? dragArea(this.#lineFrom, this.cursor) : dragLine(this.#lineFrom, this.cursor);
  }

  #oneIdea(layout: LayoutSnapshot, tool: PlacingTool): Idea {
    const object = this.#idea(layout, tool, this.cursor);
    if (!object) return {};
    const except = tool.kind === 'move' ? tool.id : undefined;
    const refusal = checkPlacement(object, this.#occupancyFor(layout, except));
    const ok = !refusal;
    const { level } = object;
    const ground = groundTiles(object);
    const tiles = (ground.length > 0 ? ground : [object]).map((tile) => ({ tile, level, ok }));
    const ghost: Ghost = { objects: [object], land: layout.land, tiles, track: loopOf(object), ok };
    return { ghost, refusal, ...(tool.kind === 'place' && { cost: costOf(object) }) };
  }

  /** Where the Avatar would stand, if it can. */
  #avatarIdea({ land, paths }: LayoutSnapshot): Idea {
    const tile = this.cursor;
    const ok = this.#session.canStandAt(tileMiddle(tile));
    const level = paths[tileKey(tile)]?.level ?? landLevel(land, tile);
    return {
      ghost: { objects: [], land, tiles: [{ tile, level, ok }], track: [], ok },
      refusal: ok ? undefined : 'Nobody can stand there. Choose a path or open ground.',
    };
  }

  /** The route as it would be with one more corner under the cursor. */
  #routeIdea(layout: LayoutSnapshot, id: number): Idea {
    const { course } = useGame.getState();
    const { land } = layout;
    const ride = this.#session.object(id);
    if (ride?.kind !== 'ride') return {};
    const { size } = rideDefinition(ride.definition);
    const next = tileWithin(ride, size, this.cursor);
    const last = course.at(-1);
    const isSame = last !== undefined && last.x === next.x && last.z === next.z;
    // The cursor may still be on the station that was clicked, where no corner could go.
    const isInside = next.x >= 0 && next.x < size.width && next.z >= 0 && next.z < size.depth;
    const corners = isSame || isInside ? course : [...course, next];
    const changed = withRoute(ride, corners, this.#occupancyFor(layout, id));
    const refusal = typeof changed === 'string' ? changed : undefined;
    const shown = typeof changed === 'string' ? { ...ride, course: corners } : changed;
    const ok = !refusal;
    const tiles = corners.flatMap((corner, index) => {
      const tile = localTile(ride, size, corner);
      const isNext = index === course.length;
      return isInPark(tile) ? [{ tile, level: landLevel(land, tile), ok: ok || !isNext }] : [];
    });
    const ghost: Ghost = { objects: [], land, tiles, track: loopOf(shown), ok };
    return { ghost, refusal, cost: costOf(shown) - costOf(ride) };
  }

  /** The spots for a row or an area of small things. */
  #spots(layout: LayoutSnapshot, tool: PlacingTool): Spot[] {
    if (tool.kind !== 'place' || !this.#lineFrom) return [];
    const tiles = this.#tiles(this.#isArea).slice(0, MOST_AT_ONCE);
    const first = this.#idea(layout, tool, this.#lineFrom);
    if (first && isFence(first)) {
      return fencesAlong(layout, dragLine(this.#lineFrom, this.cursor), first);
    }
    return tiles.flatMap((tile) => this.#idea(layout, tool, tile) ?? []);
  }

  #manyIdea(layout: LayoutSnapshot, tool: PlacingTool): Idea {
    if (tool.kind !== 'place') return {};
    const spots = this.#spots(layout, tool);
    const plan = planMany(layout, -1_000_000, tool.item, spots);
    const objects = typeof plan === 'string' ? [] : plan;
    const placed = new Set(objects.map((object) => tileKey(object)));
    const isRow = objects.some((object) => !isFence(object)) || objects.length === 0;
    return {
      ghost: {
        objects,
        land: layout.land,
        // Fences show where they go by themselves.
        tiles: isRow
          ? spots.map((spot) => ({ tile: spot, level: spot.level, ok: placed.has(tileKey(spot)) }))
          : [],
        track: [],
        ok: objects.length > 0,
      },
      refusal: typeof plan === 'string' ? plan : undefined,
      cost: objects.reduce((sum, object) => sum + costOf(object), 0),
    };
  }

  #pathIdea(layout: LayoutSnapshot): Idea {
    const { level, keepLevel } = useGame.getState();
    const { paths, land } = layout;
    const occupancy = this.#occupancyFor(layout, undefined);
    const drawn = this.#tiles(false);
    const levelOf = pathLevels(land, { level, keepLevel, tiles: drawn.map(tileKey) });
    let refusal: string | undefined;
    const tiles = drawn.map((tile) => {
      const already = paths[tileKey(tile)];
      const wanted = levelOf(tileKey(tile));
      const problem = already ? undefined : checkPathTile(tile, wanted, occupancy);
      refusal ??= problem;
      return { tile, level: already?.level ?? wanted, ok: !problem };
    });
    return {
      ghost: { objects: [], land, tiles, track: [], ok: !refusal },
      refusal,
      cost: drawn.filter((tile) => !paths[tileKey(tile)]).length * PATH_COST,
    };
  }

  /** The whole bridge or underpass, with the slopes that go past the ends of the line. */
  #crossingIdea(layout: LayoutSnapshot, over: CrossingKind): Idea {
    const { paths, land } = layout;
    const drawn = this.#tiles(false);
    const plain = (ok: boolean) =>
      drawn.map((tile) => ({
        tile,
        level: paths[tileKey(tile)]?.level ?? landLevel(land, tile),
        ok,
      }));
    // Until the line has begun there is nothing to refuse.
    if (!this.#lineFrom) {
      return { ghost: { objects: [], land, tiles: plain(true), track: [], ok: true } };
    }
    const plan = planCrossing(over, drawn.map(tileKey), this.#occupancyFor(layout, undefined));
    if (typeof plan === 'string') {
      return {
        ghost: { objects: [], land, tiles: plain(false), track: [], ok: false },
        refusal: plan,
      };
    }
    const tiles = [...plan].map(([key, level]) => ({ tile: tileOf(key), level, ok: true }));
    return {
      ghost: { objects: [], land, tiles, track: [], ok: true },
      cost: [...plan.keys()].filter((key) => !paths[key]).length * PATH_COST,
    };
  }

  #landIdea(layout: LayoutSnapshot, action: LandTool['action']): Idea {
    const { land, plots } = layout;
    const drawn = this.#tiles(true);
    const keys = drawn.map(tileKey);
    const changes =
      action === 'lake' || action === 'fill'
        ? setWater(land, plots, action === 'lake', keys)
        : shapeLand(land, plots, action, keys);
    const isPlan = typeof changes !== 'string';
    const refusal = isPlan ? checkLand(changes, this.#occupancyFor(layout, undefined)) : changes;
    const next = isPlan ? withChanges(land, changes) : land;
    // The ground round the chosen tiles can move as well, so show everything that would.
    const shown = isPlan ? new Set([...keys, ...changes.keys()]) : keys;
    const ok = !refusal;
    return {
      ghost: {
        objects: [],
        land: next,
        tiles: [...shown].map((key) => ({ tile: tileOf(key), level: landLevelOf(next, key), ok })),
        track: [],
        ok,
      },
      refusal,
      ...(isPlan && { cost: landCost(land, changes) }),
    };
  }

  #zoneIdea({ land, plots, zones }: LayoutSnapshot, theme: string | null): Idea {
    const drawn = this.#tiles(true).filter((tile) => owns(plots, tile));
    const changes = drawn.length > 0 ? zoneChanges(zones, theme, drawn.map(tileKey)) : NOT_YOURS;
    const refusal = typeof changes === 'string' ? changes : undefined;
    const ok = !refusal;
    const tiles = drawn.map((tile) => ({ tile, level: landLevel(land, tile), ok }));
    return { ghost: { objects: [], land, tiles, track: [], ok }, refusal };
  }

  #nextPiece(
    { land, plots }: LayoutSnapshot,
    coaster: PlacedCoaster,
    piece: PlacedCoaster['pieces'][number],
  ): Idea {
    const { live, layout: park } = useGame.getState();
    const longer = withPiece(coaster, piece, land, plots);
    // A piece that cannot be built is still drawn, to show why.
    const shown =
      typeof longer === 'string' ? { ...coaster, pieces: [...coaster.pieces, piece] } : longer;
    const layout = trackOf(shown);
    const from = layout.pieces.at(-1)?.from ?? 0;
    const track = layout.frames.filter((_, index) => (layout.distances[index] ?? 0) >= from - 0.01);
    const cost = costOf(shown) - costOf(coaster);
    const locked = live && park && lockReason({ ...park, research: live.research }, pieceId(piece));
    const refusal = locked ?? (typeof longer === 'string' ? longer : undefined);
    const ghost: Ghost = { objects: [], land, tiles: [], track, ok: !refusal };
    return { ghost, refusal, cost };
  }

  /** The object that would be built, with a tile under its middle. */
  #idea(layout: LayoutSnapshot, tool: PlacingTool, tile: Tile): PlacedObject | undefined {
    const { level, rotation } = useGame.getState();
    const before = tool.kind === 'move' ? this.#session.object(tool.id) : undefined;
    if (tool.kind === 'move' && !before) return undefined;
    const spot = { ...tile, level: landLevel(layout.land, tile) + level, rotation };
    const centred = (size: Size): Spot => {
      const { width, depth } = turnedSize(size, spot.rotation);
      return {
        ...spot,
        x: spot.x - Math.floor((width - 1) / 2),
        z: spot.z - Math.floor((depth - 1) / 2),
      };
    };
    const kind = before?.kind ?? (tool.kind === 'place' ? tool.item.kind : undefined);
    const name =
      before && 'definition' in before
        ? before.definition
        : tool.kind === 'place' && 'definition' in tool.item
          ? tool.item.definition
          : '';
    let place: Spot = spot;
    if (kind === 'scenery') {
      const { placing, size } = sceneryDefinition(name);
      // The mouse is nearest to one side of its tile. The keyboard turns the fence with R.
      const point = this.isKeyboard ? undefined : this.#point;
      if (placing === 'edge') {
        const isHere = point && tile.x === this.cursor.x && tile.z === this.cursor.z;
        place = isHere
          ? snapFence(layout, tile, point)
          : fenceSpot(layout, tile, facing(this.#fenceTurn ?? rotation));
      } else if (placing === 'queue') place = snapDecoration(layout, tile, rotation);
      else place = centred(size);
    } else if (kind === 'facility') {
      place = { ...spot, rotation: facePath(layout, tile, rotation) };
    } else if (kind === 'ride') place = centred(rideDefinition(name).size);
    else if (kind === 'stall') place = centred(stallDefinition(name).size);
    if (!before) return tool.kind === 'place' ? createObject(-1, tool.item, place) : undefined;
    const { x, z } = place;
    return { ...before, x, z, level: place.level, rotation: place.rotation };
  }

  #occupancyFor(layout: LayoutSnapshot, except: number | undefined): Occupancy {
    if (this.#occupancy?.layout !== layout || this.#occupancy.except !== except) {
      this.#occupancy = {
        layout,
        except,
        occupancy: new Occupancy(layout, except),
      };
    }
    return this.#occupancy.occupancy;
  }

  /** A finger never hovers, so whatever is being placed starts in the middle of the screen. */
  #bringIntoView(): void {
    const { tool } = useGame.getState();
    if (useInput.getState().device !== 'touch' || drawsLine(tool)) return;
    this.isKeyboard = false;
    this.#pointer = { across: 0, up: 0.1 };
    this.#pointAt();
    this.#pointer = undefined;
  }

  /** One finger draws, aims or slides the park. Two move the camera. */
  #touch(event: PointerEvent): void {
    if (!this.#isActive) return;
    this.#gestures.press(event.pointerId, event.clientX, event.clientY);
    if (this.#gestures.count > 1) {
      this.#surface.setPointerCapture(event.pointerId);
      this.#isPinching = true;
      this.#cancelDrag();
      this.#pointer = undefined;
      return;
    }
    this.#press(event);
  }

  #slideFinger(event: PointerEvent): void {
    const moved = this.#gestures.move(event.pointerId, event.clientX, event.clientY);
    if (!moved || !this.#isActive) return;
    if (moved.fingers > 1) {
      const { camera } = this;
      camera.pan(moved.right, moved.down, this.#surface.clientHeight);
      camera.pinch(moved.spread, moved.twist);
      return;
    }
    if (this.#isPinching) return;
    this.#moved += Math.abs(moved.right) + Math.abs(moved.down);
    const { tool } = useGame.getState();
    if (tool.kind === 'select' || tool.kind === 'route') {
      if (this.#moved > TAP_SLACK) {
        this.camera.pan(moved.right, moved.down, this.#surface.clientHeight);
      }
      return;
    }
    this.#follow(event);
    this.#pointAt();
  }

  #lift(event: PointerEvent): void {
    const left = this.#gestures.lift(event.pointerId);
    if (this.#isPinching) {
      if (left === 0) this.#isPinching = false;
      return;
    }
    const drag = this.#drag;
    this.#drag = undefined;
    if (!drag || !this.#isActive) return;
    const { tool } = useGame.getState();
    this.#follow(event);
    if (drag.kind === 'line') this.#finishLine();
    // Something large waits for its button, because a finger covers what it is aiming at.
    else if ((tool.kind === 'select' || tool.kind === 'route') && this.#moved <= TAP_SLACK) {
      this.#act();
    }
    this.#pointer = undefined;
  }

  #press(event: PointerEvent): void {
    if (!this.#isActive) return;
    // A press on the park takes the keyboard back from any panel.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    this.#surface.setPointerCapture(event.pointerId);
    this.#useMouse();
    this.#moved = 0;
    this.#follow(event);
    this.#pointAt();
    const { tool } = useGame.getState();
    if (event.button === 2) this.#drag = { kind: event.shiftKey ? 'pan' : 'orbit' };
    else if (event.button === 1) this.#drag = { kind: 'pan' };
    else if (drawsLine(tool)) {
      this.#isArea = event.shiftKey;
      this.#beginLine();
      this.#drag = { kind: 'line' };
    } else this.#drag = { kind: 'press' };
  }

  #move(event: PointerEvent): void {
    if (!this.#isActive) return;
    this.#follow(event);
    this.#moved += Math.abs(event.movementX) + Math.abs(event.movementY);
    const isDrag = this.#moved > CLICK_SLACK;
    const { tool } = useGame.getState();
    if (this.#drag?.kind === 'orbit') this.camera.orbit(event.movementX, event.movementY);
    else if (
      this.#drag?.kind === 'pan' ||
      (this.#drag?.kind === 'press' && isDrag && tool.kind === 'select')
    ) {
      this.camera.pan(event.movementX, event.movementY, this.#surface.clientHeight);
    } else {
      if (this.isKeyboard && !isDrag) return;
      this.#useMouse();
      this.#pointAt();
    }
  }

  #release(event: PointerEvent): void {
    const drag = this.#drag;
    this.#drag = undefined;
    if (!drag || !this.#isActive) return;
    this.#follow(event);
    if (drag.kind === 'line') this.#finishLine();
    else if (
      drag.kind === 'press' &&
      (this.#moved <= CLICK_SLACK || useGame.getState().tool.kind !== 'select')
    ) {
      this.#act();
    }
  }

  #beginLine(isArea = false): void {
    const { layout, tool } = useGame.getState();
    // The first fence of a row settles which side of the drag they all go on.
    const first =
      layout && tool.kind === 'place' ? this.#idea(layout, tool, this.cursor) : undefined;
    this.#fenceTurn = first && isFence(first) ? first.rotation : undefined;
    if (this.isKeyboard) this.#isArea = isArea;
    this.#lineFrom = this.cursor;
    this.refresh();
  }

  #cancelDrag(): void {
    this.#drag = undefined;
    this.#fenceTurn = undefined;
    this.#lineFrom = undefined;
    this.refresh();
  }

  #follow(event: Pick<PointerEvent, 'clientX' | 'clientY'>): void {
    const { left, top, width, height } = this.#surface.getBoundingClientRect();
    this.#pointer = {
      across: ((event.clientX - left) / width) * 2 - 1,
      up: 1 - ((event.clientY - top) / height) * 2,
    };
  }

  #ray() {
    const { across, up } = this.#pointer ?? { across: 0, up: 0 };
    return this.camera.ray(across, up, this.#surface.clientWidth / this.#surface.clientHeight);
  }

  /** Where the mouse meets the surface that the tool works on. */
  #surfacePoint(layout: LayoutSnapshot, tool: Tool): Vector | undefined {
    const { level, keepLevel } = useGame.getState();
    const { land, paths } = layout;
    const ray = this.#ray();
    if (tool.kind === 'erase') {
      const key = pathUnder(ray, paths);
      if (key !== undefined) return { ...tileMiddle(tileOf(key)), y: 0 };
    }
    const isRaised = tool.kind === 'path' || tool.kind === 'place' || tool.kind === 'move';
    const above = isRaised ? Math.max(0, level) * LEVEL_HEIGHT : 0;
    const ground = pointOnLand(ray, land, above);
    if (tool.kind !== 'path' || !keepLevel || !this.#lineFrom) return ground;
    // A level path is drawn on the flat, wherever that is clear of the ground.
    const bridge = pointOnLevel(ray, (landLevel(land, this.#lineFrom) + level) * LEVEL_HEIGHT);
    return bridge && (!ground || bridge.y > ground.y) ? bridge : ground;
  }

  #pointAt(): void {
    const { tool, layout } = useGame.getState();
    if (tool.kind === 'select' || !layout) return;
    const point = this.#surfacePoint(layout, tool);
    const tile = tileOfPoint(point);
    if (!point || !tile) return;
    const isSame = tile.x === this.cursor.x && tile.z === this.cursor.z;
    const isStill = this.#point?.x === point.x && this.#point.z === point.z;
    this.#point = { x: point.x, z: point.z };
    const isEdge =
      tool.kind === 'place' &&
      tool.item.kind === 'scenery' &&
      sceneryDefinition(tool.item.definition).placing === 'edge';
    if (isSame && (isStill || !isEdge)) return;
    this.cursor = tile;
    this.refresh();
  }

  /** Takes the keyboard back from the button that chose the tool. Tab carries on from there. */
  #useKeyboard(): void {
    this.isKeyboard = true;
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    this.#showCursor();
  }

  #useMouse(): void {
    this.isKeyboard = false;
    if (useGame.getState().cursor !== undefined) useGame.setState({ cursor: undefined });
  }

  /** Moves the cursor one tile, whichever way the camera faces. */
  #stepCursor(right: number, forward: number): void {
    const quarter = Math.round(this.camera.goal.yaw / (Math.PI / 2));
    const [cos, sin] = [
      Math.round(Math.cos((quarter * Math.PI) / 2)),
      Math.round(Math.sin((quarter * Math.PI) / 2)),
    ];
    const next = {
      x: this.cursor.x + right * cos - forward * sin,
      z: this.cursor.z - right * sin - forward * cos,
    };
    this.#useKeyboard();
    const { layout } = useGame.getState();
    if (layout && owns(layout.plots, next)) this.cursor = next;
    const { x, z } = tileMiddle(this.cursor);
    const reach = this.camera.goal.distance * 0.45;
    if (Math.hypot(x - this.camera.goal.x, z - this.camera.goal.z) > reach)
      this.camera.lookAt(x, z);
    this.refresh();
    this.#describeCursor();
  }

  /** Tells screen readers what is under the keyboard cursor. */
  #describeCursor(): void {
    const text = this.#showCursor();
    if (text) this.#session.announce(text);
  }

  /** Writes where the keyboard cursor is on the screen, and what is there. */
  #showCursor(): string | undefined {
    const { layout } = useGame.getState();
    if (!layout) return undefined;
    const object = this.#objectAt(layout, this.cursor);
    const path = layout.paths[tileKey(this.cursor)];
    const what = object
      ? nameOf(object)
      : path
        ? path.kind === 'queue'
          ? 'queue line'
          : 'path'
        : isWet(layout.land, tileKey(this.cursor))
          ? 'lake'
          : 'grass';
    const height = landLevel(layout.land, this.cursor);
    // Counted from the south-west corner of the park.
    const west = Math.min(...layout.plots.map((plot) => plotCorner(plot).x));
    const theme = themeOf(layout.zones[tileKey(this.cursor)]);
    const more = `${height ? `, ${height} m high` : ''}${theme ? `, in the ${theme.name} zone` : ''}`;
    const cursor = `Column ${this.cursor.x - west + 1}, row ${PARK_TILES - this.cursor.z}: ${what}${more}`;
    useGame.setState({ cursor });
    return cursor;
  }

  #objectAt(layout: LayoutSnapshot, { x, z }: Tile): PlacedObject | undefined {
    const isOn = (tiles: readonly Tile[]) => tiles.some((tile) => tile.x === x && tile.z === z);
    return (
      layout.objects.find((object) => isOn(groundTiles(object))) ??
      layout.objects.find((object) => object.kind === 'scenery' && isOn([object]))
    );
  }

  /** Everybody who can be clicked on. People on Rides and in buildings are out of reach. */
  *#people(kind: 'visitor' | 'staff'): Generator<{ id: number; at: Vector }> {
    const { view } = this.#session;
    if (!view) return;
    if (kind === 'staff') {
      for (const { id, x, y, z } of view.snapshot.staff) yield { id, at: { x, y, z } };
      return;
    }
    for (let index = 0; index < view.visitorCount; index++) {
      const field = (name: keyof typeof VISITOR) =>
        view.visitors[index * VISITOR_FIELDS + VISITOR[name]] as number;
      if (field('activity') === RIDING || field('activity') === INSIDE) continue;
      yield { id: field('id'), at: { x: field('x'), y: field('y'), z: field('z') } };
    }
  }

  /** What a click with nothing to build would select. */
  #selectionUnder(layout: LayoutSnapshot): Selection | undefined {
    if (this.isKeyboard) {
      const object = this.#objectAt(layout, this.cursor);
      if (object) return { kind: 'object', id: object.id };
      for (const kind of ['staff', 'visitor'] as const) {
        for (const { id, at } of this.#people(kind)) {
          const { x, z } = tileAt(at.x, at.z);
          if (x === this.cursor.x && z === this.cursor.z) return { kind, id };
        }
      }
      return undefined;
    }
    const ray = this.#ray();
    const object = objectHit(ray, layout.objects, layout.land);
    let best: (Selection & { distance: number }) | undefined = object && {
      kind: 'object',
      ...object,
    };
    for (const kind of ['visitor', 'staff'] as const) {
      const hit = personHit(ray, this.#people(kind));
      if (hit && hit.distance < (best?.distance ?? Infinity)) best = { kind, ...hit };
    }
    return best && { kind: best.kind, id: best.id };
  }

  /** A click, or a press of Enter. */
  #act(): void {
    const { tool, layout, refusal, editing } = useGame.getState();
    if (!layout) return;
    if (this.#lineFrom) {
      this.#finishLine();
      return;
    }
    switch (tool.kind) {
      case 'place':
      case 'move': {
        const object = this.#idea(layout, tool, this.cursor);
        if (refusal || !object) {
          tell(refusal ?? 'That cannot go there.');
          return;
        }
        const { x, z, level, rotation } = object;
        const spot = { x, z, level, rotation };
        if (tool.kind === 'move') {
          void this.#session.send({ type: 'move', id: tool.id, spot });
          useGame.setState({ tool: { kind: 'select' } });
          this.#session.select({ kind: 'object', id: tool.id });
        } else void this.#session.place(tool.item, spot);
        return;
      }
      case 'avatar':
        useGame.setState({ tool: { kind: 'select' } });
        if (refusal) tell(refusal);
        else this.#session.startAt(tileMiddle(this.cursor));
        return;
      case 'route':
        this.#addCorner(tool.id);
        return;
      case 'path':
      case 'crossing':
      case 'erase':
      case 'land':
      case 'area':
      case 'zone':
        this.#beginLine();
        return;
      case 'select': {
        if (this.isKeyboard && editing !== undefined) {
          void this.#session.addNextPiece();
          return;
        }
        const selection = this.#selectionUnder(layout);
        const isEditing = selection?.kind === 'object' && selection.id === editing;
        this.#session.select(selection);
        useGame.setState({ editing: isEditing ? editing : undefined });
      }
    }
  }

  #finishLine(): void {
    const { tool, level, keepLevel, layout, refusal } = useGame.getState();
    const from = this.#lineFrom;
    if (!from || !layout) {
      this.#lineFrom = undefined;
      return;
    }
    const spots = tool.kind === 'place' ? this.#spots(layout, tool) : [];
    this.#lineFrom = undefined;
    this.#fenceTurn = undefined;
    const to = this.cursor;
    const send = this.#session.send.bind(this.#session);
    if (refusal && tool.kind !== 'erase') tell(refusal);
    else if (tool.kind === 'place') {
      const [only] = spots;
      if (only && spots.length === 1) {
        const { x, z, level: height, rotation } = only;
        void this.#session.place(tool.item, { x, z, level: height, rotation });
      } else {
        const plain = spots.map(({ x, z, level: height, rotation }) => ({
          x,
          z,
          level: height,
          rotation,
        }));
        void send({ type: 'placeMany', item: tool.item, spots: plain });
      }
    } else if (tool.kind === 'path') {
      const tiles = dragLine(from, to).map(tileKey);
      void send({ type: 'layPath', kind: tool.path, level, keepLevel, tiles });
    } else if (tool.kind === 'crossing') {
      const tiles = dragLine(from, to).map(tileKey);
      void send({ type: 'layCrossing', over: tool.over, tiles });
    } else if (tool.kind === 'land') {
      const tiles = dragArea(from, to).map(tileKey);
      const { action } = tool;
      void send(
        action === 'lake' || action === 'fill'
          ? { type: 'setWater', water: action === 'lake', tiles }
          : { type: 'shapeLand', action, tiles },
      );
    } else if (tool.kind === 'zone') {
      const tiles = dragArea(from, to).map(tileKey);
      void send({ type: 'setZone', theme: tool.theme, tiles });
    } else if (tool.kind === 'area') {
      void send({ type: 'setArea', id: tool.staff, area: { from, to } });
      useGame.setState({ tool: { kind: 'select' } });
      this.#session.select({ kind: 'staff', id: tool.staff });
    } else if (tool.kind === 'erase') this.#erase(layout, dragLine(from, to).map(tileKey));
    this.refresh();
  }

  #erase(layout: LayoutSnapshot, tiles: readonly number[]): void {
    const under = this.isKeyboard
      ? this.#objectAt(layout, this.cursor)?.id
      : objectUnder(this.#ray(), layout.objects, layout.land);
    if (tiles.length === 1 && under !== undefined) {
      void this.#session.deleteObject(under);
      return;
    }
    const paths = tiles.filter((key) => layout.paths[key]);
    if (paths.length > 0) void this.#session.send({ type: 'deletePath', tiles: paths });
    else {
      tell(tiles.includes(GATE_KEY) ? 'The gate must stay.' : 'There is nothing here to remove.');
    }
  }
}

type PlacingTool = Extract<Tool, { kind: 'place' | 'move' }>;
type LandTool = Extract<Tool, { kind: 'land' }>;

/** What a tool would do, and why it cannot. */
interface Idea {
  readonly ghost?: Ghost;
  readonly refusal?: string | undefined;
  readonly cost?: number;
}
