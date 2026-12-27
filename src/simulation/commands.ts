import type {
  Buildable,
  CoasterDesign,
  PlacedCoaster,
  PlacedObject,
  PlacedRide,
} from './building/objects.ts';
import {
  costOf,
  createObject,
  groundTiles,
  isAttraction,
  nameOf,
  coasterThemeOf,
  trackOf,
} from './building/objects.ts';
import { planCrossing } from './building/crossing.ts';
import type { CrossingKind } from './building/crossing.ts';
import { edgeOf, fenceAcrossPath, isFence, isQueueDecoration } from './building/edges.ts';
import { SALVAGE, makeEdit, redo, undo } from './building/edits.ts';
import type { Edit } from './building/edits.ts';
import { NOT_YOURS, landLevelOf, landTile, setWater, shapeLand } from './building/land.ts';
import type { Land, LandAction, LandChanges } from './building/land.ts';
import { Occupancy } from './building/occupancy.ts';
import type { Built } from './building/occupancy.ts';
import { layPath, removePath } from './building/paths.ts';
import {
  checkLand,
  checkPathTile,
  checkPlacement,
  checkTrackBounds,
} from './building/placement.ts';
import { owns, plotPrice, plotProblem, withPlot } from './building/plots.ts';
import type { Plots } from './building/plots.ts';
import { zoneChanges } from './building/zones.ts';
import type { Speed } from './calendar.ts';
import { discardItem, giveAvatar, takeBite } from './carrying.ts';
import { BLUEPRINTS, THEMES } from './content/catalogue.ts';
import type { Place, TrackPiece } from './content/schema.ts';
import { CLOSING_PIECE, CLOSING_REACH, STATION_PIECE, tightestRadius } from './coaster/pieces.ts';
import { isInversion } from './coaster/inversions.ts';
import { isFinished } from './coaster/design.ts';
import { suitsStyle } from './coaster/stations.ts';
import { COASTER_STYLES, styleOf } from './coaster/styles.ts';
import { LIMITS } from './coaster/limits.ts';
import { setFastPass } from './fast-pass.ts';
import { EVENT_CHOICES } from './seasons.ts';
import type { EventChoice } from './seasons.ts';
import { tileKey, tileOf } from './grid.ts';
import type { Spot, Tile } from './grid.ts';
import { borrow, repay } from './loans.ts';
import { formatMoney, moneyProblem, post } from './money.ts';
import type { Category } from './money.ts';
import { buildLock, chooseResearch, lockReason, pieceId, setBudget } from './research.ts';
import { avatarLeavesRide, beginTest, clearQueue, joinQueue, leaveQueue } from './rides/operate.ts';
import { definitionFor } from './rides/placed.ts';
import { RELIABILITY, isWorking } from './rides/reliability.ts';
import { STAFF_SETTINGS, dismiss, hire, setArea } from './staff/staff.ts';
import type { ActId } from './staff/acts.ts';
import type { Area, Role } from './staff/staff.ts';
import { MOST_STOCK, clearStallQueue, restock } from './stalls.ts';
import { AVATAR, findObject, replaceObject } from './state.ts';
import type { ParkState, SeatChoice } from './state.ts';
import { length, subtract } from './vector.ts';

/** Everything the page can ask the simulation to do. The page changes park state no other way. */
export type Command =
  | { readonly type: 'place'; readonly item: Buildable; readonly spot: Spot }
  /** Places as many as fit, and leaves out the rest. Used for dragging a row of scenery. */
  | { readonly type: 'placeMany'; readonly item: Buildable; readonly spots: readonly Spot[] }
  | { readonly type: 'move'; readonly id: number; readonly spot: Spot }
  | { readonly type: 'delete'; readonly id: number }
  /**
   * Tiles are listed in the order they were drawn. `level` counts up from the ground. A level
   * path keeps to the height of its first tile, which makes bridges and tunnels.
   */
  | {
      readonly type: 'layPath';
      readonly kind: 'path' | 'queue';
      readonly level: number;
      readonly keepLevel?: boolean;
      readonly tiles: readonly number[];
    }
  /** A bridge or an underpass, along the tiles that it was drawn over. It works out its own slopes. */
  | { readonly type: 'layCrossing'; readonly over: CrossingKind; readonly tiles: readonly number[] }
  | { readonly type: 'shapeLand'; readonly action: LandAction; readonly tiles: readonly number[] }
  | { readonly type: 'setWater'; readonly water: boolean; readonly tiles: readonly number[] }
  /** Puts tiles into the zone of a theme, or takes them out of any zone. It is free. */
  | { readonly type: 'setZone'; readonly theme: string | null; readonly tiles: readonly number[] }
  /** Buys more land for the park. It is kept for good, so it cannot be undone. */
  | { readonly type: 'buyPlot'; readonly plot: number }
  | { readonly type: 'deletePath'; readonly tiles: readonly number[] }
  | { readonly type: 'undo' }
  | { readonly type: 'redo' }
  | { readonly type: 'addPiece'; readonly id: number; readonly piece: TrackPiece }
  /** Changes the building that a Coaster starts from. It is free, and the track stays as it is. */
  | { readonly type: 'setStation'; readonly id: number; readonly station: string }
  | { readonly type: 'closeCircuit'; readonly id: number }
  | { readonly type: 'removePiece'; readonly id: number }
  | { readonly type: 'testCoaster'; readonly id: number }
  /** Changes the corners of a Ride's route. They are measured as `PlacedRide.course` says. */
  | { readonly type: 'setRoute'; readonly id: number; readonly course: readonly Tile[] }
  | { readonly type: 'setOpen'; readonly id: number; readonly open: boolean }
  | { readonly type: 'setPrice'; readonly id: number; readonly price: number }
  /** How many of its product a Stall is filled up to at each delivery. */
  | { readonly type: 'setStock'; readonly id: number; readonly stock: number }
  | { readonly type: 'restock'; readonly id: number }
  | { readonly type: 'setInspections'; readonly id: number; readonly days: number }
  | { readonly type: 'hire'; readonly role: Role; readonly act?: ActId }
  | { readonly type: 'dismiss'; readonly id: number }
  | { readonly type: 'setArea'; readonly id: number; readonly area: Area | null }
  | { readonly type: 'borrow' | 'repay'; readonly pennies: number }
  | { readonly type: 'setResearchBudget'; readonly pennies: number }
  | { readonly type: 'chooseResearch'; readonly id: string | null }
  | { readonly type: 'rename'; readonly id: number; readonly name: string }
  | { readonly type: 'setParkOpen'; readonly open: boolean }
  | { readonly type: 'setEntryPrice'; readonly price: number }
  /** Sells fast passes at the gate at this price, or stops selling them. */
  | { readonly type: 'setFastPass'; readonly price: number | null }
  | { readonly type: 'setEvent'; readonly event: EventChoice }
  | { readonly type: 'setFireworks'; readonly nightly: boolean }
  | { readonly type: 'setUnlimitedMoney'; readonly unlimited: boolean }
  | { readonly type: 'setSpeed'; readonly speed: Speed }
  | { readonly type: 'renamePark'; readonly name: string }
  /** The Avatar takes a place at the back of a queue. */
  | { readonly type: 'joinQueue'; readonly id: number; readonly seat: SeatChoice }
  | { readonly type: 'leaveQueue' }
  /** The Avatar gets off, wherever the Ride is. */
  | { readonly type: 'skipRide' }
  /** Steers the car that the Avatar is in, on a Ride where that is possible. */
  | { readonly type: 'steerRide'; readonly right: number; readonly ahead: number }
  /** The Avatar takes something from a Stall, which is always free. */
  | { readonly type: 'takeItem'; readonly id: number }
  /** The Avatar takes one bite or sip. */
  | { readonly type: 'takeBite' }
  | { readonly type: 'discardItem'; readonly place: Place };

/** Prices stop here, so that they always fit on the screen. */
export const HIGHEST_PRICE = 10_000;
const LONGEST_NAME = 40;
/** The most copies of an item that one drag can place. */
export const MOST_AT_ONCE = 400;
/** Pennies for each tile of path. */
export const PATH_COST = 1_000;
/** Pennies for each level that each tile goes up or down. */
export const LAND_COST = 500;
/** Pennies for each tile of water, whether it is added or taken away. */
export const WATER_COST = 1_500;

const GONE = 'That is no longer there.';
const tidyName = (name: string) => name.trim().slice(0, LONGEST_NAME);
const isPrice = (price: number) => Number.isInteger(price) && price >= 0 && price <= HIGHEST_PRICE;

const occupancyOf = (state: ParkState, except?: number) => new Occupancy(state, except);

type Change = Partial<Pick<Edit, 'objects' | 'paths' | 'land' | 'zones'>>;

/** Makes a change that costs money, or says why it is too dear. A negative cost gives money back. */
function buy(state: ParkState, category: Category, cost: number, change: Change) {
  const problem = moneyProblem(state, cost);
  if (problem) return problem;
  const money = { category, pennies: 0 - cost };
  makeEdit(state, { objects: [], paths: [], land: [], zones: [], ...change, money });
  return undefined;
}

const DAMAGED = 'This Blueprint is damaged and cannot be built.';

/** The page's word is not enough for a saved Blueprint, because anything can happen to a file. */
function isBuildable({ name, style, theme, station, price, pieces }: CoasterDesign): boolean {
  return (
    typeof name === 'string' &&
    name.length <= LONGEST_NAME &&
    Object.hasOwn(COASTER_STYLES, style) &&
    BLUEPRINTS.some(({ id }) => id === theme) &&
    (station === undefined || suitsStyle(station, style)) &&
    isPrice(price) &&
    isFinished({ pieces }) &&
    pieces.every((piece, index) => {
      const { kind, length: metres, turn, slope, bank, speed = 0 } = piece;
      const isSound = [metres, turn, slope, bank, speed].every(Number.isFinite);
      if (kind === 'station' || kind === 'close') {
        return isSound && (index === 0) === (kind === 'station') && metres <= STATION_PIECE.length;
      }
      return (
        isSound &&
        pieceProblem({ style, theme, pieces: pieces.slice(0, index) }, piece) === undefined
      );
    })
  );
}

function place(state: ParkState, item: Buildable, spot: Spot): string | undefined {
  const locked = buildLock(state, item);
  if (locked) return locked;
  if (item.kind === 'saved-blueprint' && !isBuildable(item.design)) return DAMAGED;
  const object = createObject(state.nextId, item, spot);
  const refusal = checkPlacement(object, occupancyOf(state));
  if (refusal) return refusal;
  const problem = buy(state, 'building', costOf(object), {
    objects: [{ before: null, after: object }],
  });
  if (!problem) state.nextId++;
  return problem;
}

/**
 * Works out which of many copies of an item fit, each beside the ones before it. The page uses it
 * for the preview of a drag. Returns the first reason if none of them do.
 */
export function planMany(
  built: Built,
  firstId: number,
  item: Buildable,
  spots: readonly Spot[],
): PlacedObject[] | string {
  const placed: PlacedObject[] = [];
  const occupancy = new Occupancy(built);
  const keys = new Set<string>();
  let reason: string | undefined;
  for (const spot of spots) {
    const object = createObject(firstId + placed.length, item, spot);
    const isFenceItem = isFence(object);
    const places = isFenceItem
      ? [`edge ${edgeOf(object)}`]
      : (groundTiles(object).length > 0 ? groundTiles(object) : [object]).map(
          (tile) => `tile ${tileKey(tile)}`,
        );
    const refusal = places.some((place) => keys.has(place))
      ? 'There is no room for it here.'
      : checkPlacement(object, occupancy);
    if (refusal) reason ??= refusal;
    else {
      placed.push(object);
      for (const place of places) keys.add(place);
    }
  }
  return placed.length > 0 ? placed : (reason ?? 'There is no room for it here.');
}

function placeMany(state: ParkState, item: Buildable, spots: readonly Spot[]): string | undefined {
  const locked = buildLock(state, item);
  if (locked) return locked;
  const placed = planMany(state, state.nextId, item, spots.slice(0, MOST_AT_ONCE));
  if (typeof placed === 'string') return placed;
  const cost = placed.reduce((sum, object) => sum + costOf(object), 0);
  const problem = buy(state, 'building', cost, {
    objects: placed.map((after) => ({ before: null, after })),
  });
  if (!problem) state.nextId += placed.length;
  return problem;
}

function move(state: ParkState, id: number, spot: Spot): string | undefined {
  const before = findObject(state, id);
  if (!before) return GONE;
  const { x, z, level, rotation } = spot;
  const moved = { ...before, x, z, level, rotation };
  // A Coaster in a new place needs a new test run, like one with new track.
  const after: PlacedObject =
    moved.kind === 'coaster' ? { ...moved, open: false, test: null } : moved;
  const refusal = checkPlacement(after, occupancyOf(state, id));
  if (refusal) return refusal;
  return buy(state, 'building', 0, { objects: [{ before, after }] });
}

/** A Ride with another route, or a reason why it cannot have one. */
export function withRoute(
  ride: PlacedRide,
  course: readonly Tile[],
  occupancy: Occupancy,
): PlacedRide | string {
  if (definitionFor(ride).engine !== 'transport') return 'That Ride has no route.';
  const isWhole = course.every(({ x, z }) => Number.isInteger(x) && Number.isInteger(z));
  if (!isWhole) return 'Choose whole tiles.';
  const changed = { ...ride, course: course.map(({ x, z }) => ({ x, z })) };
  return checkPlacement(changed, occupancy) ?? changed;
}

function setRoute(state: ParkState, id: number, course: readonly Tile[]): string | undefined {
  const before = findObject(state, id);
  if (before?.kind !== 'ride') return GONE;
  const after = withRoute(before, course, occupancyOf(state, id));
  if (typeof after === 'string') return after;
  // Making it shorter gives the money back, so that trying out ideas is free.
  return buy(state, 'building', costOf(after) - costOf(before), { objects: [{ before, after }] });
}

function remove(state: ParkState, id: number): string | undefined {
  const before = findObject(state, id);
  if (!before) return GONE;
  return buy(state, 'salvage', -Math.round(costOf(before) * SALVAGE), {
    objects: [{ before, after: null }],
  });
}

/** The level that each tile of a new path goes at. */
export function pathLevels(
  land: Land,
  { level, keepLevel = false, tiles }: Pick<PathDrawing, 'level' | 'keepLevel' | 'tiles'>,
): (key: number) => number {
  const first = landLevelOf(land, tiles[0] ?? 0);
  return (key) => (keepLevel ? first : landLevelOf(land, key)) + level;
}

type PathDrawing = Extract<Command, { type: 'layPath' }>;

function drawPath(state: ParkState, drawing: PathDrawing): string | undefined {
  const { kind, tiles } = drawing;
  const levelOf = pathLevels(state.land, drawing);
  const occupancy = occupancyOf(state);
  for (const key of tiles) {
    if (state.paths[key]) continue;
    const refusal = checkPathTile(tileOf(key), levelOf(key), occupancy);
    if (refusal) return refusal;
  }
  return buyPath(state, kind, tiles, levelOf);
}

function drawCrossing(
  state: ParkState,
  over: CrossingKind,
  drawn: readonly number[],
): string | undefined {
  const plan = planCrossing(over, drawn, occupancyOf(state));
  if (typeof plan === 'string') return plan;
  return buyPath(state, 'path', [...plan.keys()], (key) => plan.get(key) as number);
}

/** Lays tiles that are known to fit. */
function buyPath(
  state: ParkState,
  kind: 'path' | 'queue',
  tiles: readonly number[],
  levelOf: (key: number) => number,
): string | undefined {
  const changed = layPath(state.paths, kind, tiles, levelOf);
  const added = [...changed.keys()].filter((key) => !state.paths[key]).length;
  if (changed.size === 0) return 'There is already a path here.';
  const after = { ...state.paths, ...Object.fromEntries(changed) };
  const fence = fenceAcrossPath(state.objects, after, changed.keys());
  if (fence) return `${nameOf(fence)} is in the way.`;
  return buy(state, 'building', added * PATH_COST, {
    paths: [...changed].map(([key, tile]) => ({
      key,
      before: state.paths[key] ?? null,
      after: tile,
    })),
  });
}

function deletePath(state: ParkState, tiles: readonly number[]): string | undefined {
  const changed = removePath(state.paths, tiles);
  const removed = [...changed.values()].filter((tile) => !tile).length;
  if (removed === 0) return 'There is no path here that can be removed.';
  // Decorations go with the queue line that they stand over.
  const decorations = state.objects.filter(
    (object) =>
      isQueueDecoration(object) &&
      changed.get(tileKey(object)) === undefined &&
      changed.has(tileKey(object)),
  );
  const worth = decorations.reduce((sum, object) => sum + costOf(object), removed * PATH_COST);
  return buy(state, 'salvage', -Math.round(worth * SALVAGE), {
    objects: decorations.map((before) => ({ before, after: null })),
    paths: [...changed].map(([key, after]) => ({
      key,
      before: state.paths[key] ?? null,
      after: after ?? null,
    })),
  });
}

/** What a change to the land costs, in pennies. */
export const landCost = (land: Land, changes: LandChanges): number =>
  [...changes].reduce((sum, [key, { level, water }]) => {
    const before = landTile(land, tileOf(key));
    const wet = before.water === water ? 0 : WATER_COST;
    return sum + Math.abs(level - before.level) * LAND_COST + wet;
  }, 0);

function changeLand(state: ParkState, changes: LandChanges | string): string | undefined {
  if (typeof changes === 'string') return changes;
  const refusal = checkLand(changes, occupancyOf(state));
  if (refusal) return refusal;
  return buy(state, 'land', landCost(state.land, changes), {
    land: [...changes].map(([key, after]) => ({
      key,
      before: landTile(state.land, tileOf(key)),
      after,
    })),
  });
}

function setZone(state: ParkState, theme: string | null, tiles: readonly number[]) {
  if (theme !== null && !THEMES.some(({ id }) => id === theme)) return 'There is no such theme.';
  const inside = tiles.filter((key) => owns(state.plots, tileOf(key)));
  if (inside.length === 0) return NOT_YOURS;
  const zones = zoneChanges(state.zones, theme, inside);
  return typeof zones === 'string' ? zones : buy(state, 'building', 0, { zones });
}

function buyPlot(state: ParkState, plot: number): string | undefined {
  const price = plotPrice(state.plots);
  const problem = plotProblem(state.plots, plot) ?? moneyProblem(state, price);
  if (problem) return problem;
  state.plots = withPlot(state.plots, plot);
  post(state, 'land', -price);
  state.layoutVersion++;
  return undefined;
}

/** Says why a piece cannot be laid after the end of the track, or undefined if it can. */
function pieceProblem(
  coaster: Pick<PlacedCoaster, 'pieces' | 'style' | 'theme'>,
  piece: TrackPiece,
): string | undefined {
  const { name, without } = styleOf(coaster.style);
  if (without?.includes(piece.kind)) return `The ${name} has no pieces like that.`;
  const { pieceLength, launchSpeed, launchPush } = LIMITS;
  const { least, most } = isInversion(piece.kind) ? pieceLength[piece.kind] : pieceLength.track;
  if (!(piece.length >= least && piece.length <= most)) return 'That piece has the wrong length.';
  if (piece.kind === 'launch') {
    const speed = piece.speed ?? launchSpeed.usual;
    if (!(speed >= launchSpeed.least && speed <= launchSpeed.most)) {
      return 'That launch speed is outside the limits.';
    }
    const { push = launchPush.least } = piece;
    if (!(push >= launchPush.least && push <= launchPush.most)) {
      return 'That launch is outside the limits.';
    }
  }
  if (piece.scene !== undefined && !(piece.scene in coasterThemeOf(coaster).scenes)) {
    return 'This Coaster has no scene like that.';
  }
  if (!isInversion(piece.kind)) return undefined;
  const before = coaster.pieces.at(-1);
  if (before && (before.slope !== 0 || before.bank !== 0)) {
    return 'This must start from track that is level and not banked. Add a level piece first.';
  }
  return undefined;
}

/** Works out a Coaster with one more piece, or a reason why it cannot have one. */
export function withPiece(
  coaster: PlacedCoaster,
  piece: TrackPiece,
  land: Land,
  plots: Plots,
): PlacedCoaster | string {
  const { pieces } = coaster;
  if (pieces.at(-1)?.kind === 'close') return 'The circuit is already closed.';
  if (piece.kind === 'station' && pieces.length > 0) return 'The station must come first.';
  const problem = piece.kind === 'close' ? undefined : pieceProblem(coaster, piece);
  if (problem) return problem;
  const longer: PlacedCoaster = {
    ...coaster,
    pieces: [...pieces, piece.kind === 'station' ? STATION_PIECE : piece],
    open: false,
    test: null,
  };
  return checkTrackBounds(longer, land, plots) ?? longer;
}

/** Works out the finished circuit, or a reason why the ends cannot be joined yet. */
export function withClosedCircuit(
  coaster: PlacedCoaster,
  land: Land,
  plots: Plots,
): PlacedCoaster | string {
  const track = trackOf(coaster);
  const [start, end] = [track.frames[0], track.end];
  if (coaster.pieces.length < 3 || !start) return 'Build more track first.';
  const gap = length(subtract(start.position, end.position));
  if (gap > CLOSING_REACH) return `The ends are ${Math.round(gap)} m apart. Bring them closer.`;
  const closed = withPiece(coaster, CLOSING_PIECE, land, plots);
  if (typeof closed === 'string') return closed;
  const stretch = trackOf(closed).pieces.at(-1);
  const joining = trackOf(closed).frames.slice(-Math.max(8, Math.round(gap * 8)));
  if (!stretch || stretch.to - stretch.from > gap * 1.8 + 6) {
    return 'The ends do not face each other. Turn the track towards the start.';
  }
  return tightestRadius(joining) < LIMITS.smallestRadius
    ? 'Joining the ends would make too sharp a bend. Line them up better.'
    : closed;
}

function changeTrack(state: ParkState, id: number, next: PlacedCoaster | string) {
  const before = findObject(state, id);
  if (typeof next === 'string') return next;
  if (!before) return GONE;
  // Taking a piece away gives all its money back, so that trying out ideas is free.
  return buy(state, 'building', costOf(next) - costOf(before), {
    objects: [{ before, after: next }],
  });
}

function setStation(state: ParkState, id: number, station: string): string | undefined {
  const before = findObject(state, id);
  if (before?.kind !== 'coaster') return GONE;
  if (!suitsStyle(station, before.style)) return 'That building does not suit this Coaster.';
  const { station: old = before.theme, ...rest } = before;
  if (old === station) return undefined;
  const after = station === before.theme ? rest : { ...rest, station };
  return buy(state, 'building', 0, { objects: [{ before, after }] });
}

function setOpen(state: ParkState, id: number, open: boolean): string | undefined {
  const object = findObject(state, id);
  if (!object || !('open' in object)) return GONE;
  if (open && object.kind === 'coaster' && !object.test?.passed) {
    return 'This Coaster must pass a test run before it can open.';
  }
  replaceObject(state, { ...object, open });
  if (!open) {
    clearQueue(state, id);
    clearStallQueue(state, id);
  }
  return undefined;
}

/** Changes the park, or returns the reason why not in words that the Player can read. */
export function applyCommand(state: ParkState, command: Command): string | undefined {
  if (state.failed) return 'This park has closed. Load an earlier save to carry on.';
  switch (command.type) {
    case 'place':
      return place(state, command.item, command.spot);
    case 'placeMany':
      return placeMany(state, command.item, command.spots);
    case 'move':
      return move(state, command.id, command.spot);
    case 'delete':
      return remove(state, command.id);
    case 'layPath':
      return drawPath(state, command);
    case 'layCrossing':
      return drawCrossing(state, command.over, command.tiles);
    case 'deletePath':
      return deletePath(state, command.tiles);
    case 'shapeLand':
      return changeLand(state, shapeLand(state.land, state.plots, command.action, command.tiles));
    case 'setWater':
      return changeLand(state, setWater(state.land, state.plots, command.water, command.tiles));
    case 'setZone':
      return setZone(state, command.theme, command.tiles);
    case 'buyPlot':
      return buyPlot(state, command.plot);
    case 'undo':
      return undo(state);
    case 'redo':
      return redo(state);
    case 'addPiece':
    case 'closeCircuit':
    case 'removePiece': {
      const coaster = findObject(state, command.id);
      if (coaster?.kind !== 'coaster') return GONE;
      if (command.type === 'addPiece') {
        const locked = lockReason(state, pieceId(command.piece));
        if (locked) return locked;
        return command.piece.kind === 'close'
          ? changeTrack(state, command.id, withClosedCircuit(coaster, state.land, state.plots))
          : changeTrack(
              state,
              command.id,
              withPiece(coaster, command.piece, state.land, state.plots),
            );
      }
      if (command.type === 'closeCircuit') {
        return changeTrack(state, command.id, withClosedCircuit(coaster, state.land, state.plots));
      }
      if (coaster.pieces.length === 0) return 'There is no track to remove.';
      return changeTrack(state, command.id, {
        ...coaster,
        pieces: coaster.pieces.slice(0, -1),
        open: false,
        test: null,
      });
    }
    case 'setStation':
      return setStation(state, command.id, command.station);
    case 'setRoute':
      return setRoute(state, command.id, command.course);
    case 'testCoaster': {
      const coaster = findObject(state, command.id);
      return coaster?.kind === 'coaster' ? beginTest(state, coaster) : GONE;
    }
    case 'setOpen':
      return setOpen(state, command.id, command.open);
    case 'setPrice': {
      const object = findObject(state, command.id);
      if (!object || !('price' in object)) return GONE;
      if (!isPrice(command.price)) return `Choose a price up to ${formatMoney(HIGHEST_PRICE)}.`;
      replaceObject(state, { ...object, price: command.price });
      return undefined;
    }
    case 'setStock': {
      const stall = findObject(state, command.id);
      if (stall?.kind !== 'stall') return GONE;
      const { stock } = command;
      if (!Number.isInteger(stock) || stock < 0 || stock > MOST_STOCK) {
        return `Choose a stock level from 0 to ${MOST_STOCK}.`;
      }
      replaceObject(state, { ...stall, stock });
      return undefined;
    }
    case 'restock':
      return restock(state, command.id);
    case 'setInspections': {
      const object = findObject(state, command.id);
      if (!object || !isAttraction(object)) return GONE;
      if (!(RELIABILITY.intervals as readonly number[]).includes(command.days)) {
        return 'Choose one of the inspection intervals.';
      }
      replaceObject(state, { ...object, inspectEvery: command.days });
      return undefined;
    }
    case 'hire':
      return state.money < 0 && !state.unlimitedMoney
        ? moneyProblem(state, STAFF_SETTINGS[command.role].wage)
        : hire(state, command.role, command.act);
    case 'dismiss':
      return dismiss(state, command.id);
    case 'setArea':
      return setArea(state, command.id, command.area);
    case 'borrow':
      return borrow(state, command.pennies);
    case 'repay':
      return repay(state, command.pennies);
    case 'setResearchBudget':
      return setBudget(state, command.pennies);
    case 'chooseResearch':
      return chooseResearch(state, command.id);
    case 'rename': {
      const object = findObject(state, command.id);
      const name = tidyName(command.name);
      if (object?.kind !== 'coaster') return GONE;
      if (name === '') return 'Enter a name.';
      replaceObject(state, { ...object, name });
      return undefined;
    }
    case 'setParkOpen':
      state.open = command.open;
      return undefined;
    case 'setEntryPrice':
      if (!isPrice(command.price)) return `Choose a price up to ${formatMoney(HIGHEST_PRICE)}.`;
      state.entryPrice = command.price;
      return undefined;
    case 'setFastPass':
      if (command.price !== null && !isPrice(command.price)) {
        return `Choose a price up to ${formatMoney(HIGHEST_PRICE)}.`;
      }
      setFastPass(state, command.price);
      return undefined;
    case 'setEvent':
      if (!EVENT_CHOICES.includes(command.event)) return 'There is no event like that.';
      state.event = command.event;
      return undefined;
    case 'setFireworks':
      // A display that has been paid for goes on to its end.
      state.fireworks = { ...state.fireworks, nightly: command.nightly };
      return undefined;
    case 'setUnlimitedMoney':
      if (state.mode !== 'sandbox') return 'Only Sandbox parks can have unlimited money.';
      state.unlimitedMoney = command.unlimited;
      return undefined;
    case 'setSpeed':
      state.speed = command.speed;
      return undefined;
    case 'renamePark':
      if (tidyName(command.name) === '') return 'Enter a name.';
      state.name = tidyName(command.name);
      return undefined;
    case 'joinQueue': {
      const object = findObject(state, command.id);
      if (!object || !isAttraction(object)) return GONE;
      if (!object.open) return 'That Ride is closed.';
      const runtime = state.attractions[command.id];
      if (!runtime || !isWorking(runtime)) return 'That Ride has broken down.';
      if (state.avatar.status !== 'walking') return 'You are already in a queue or on a Ride.';
      joinQueue(state, command.id, AVATAR);
      state.avatar = { status: 'queueing', attraction: command.id, seat: command.seat };
      return undefined;
    }
    case 'leaveQueue':
      if (state.avatar.status !== 'queueing') return undefined;
      leaveQueue(state, AVATAR);
      state.avatar = { status: 'walking' };
      return undefined;
    case 'skipRide':
      avatarLeavesRide(state);
      return undefined;
    case 'steerRide': {
      const share = (value: number) => (value >= -1 && value <= 1 ? value : 0);
      state.steering = { right: share(command.right), ahead: share(command.ahead) };
      return undefined;
    }
    case 'takeItem': {
      const stall = findObject(state, command.id);
      if (stall?.kind !== 'stall') return GONE;
      if (!stall.open) return 'That Stall is closed.';
      if ((state.stalls[command.id]?.stock ?? 0) <= 0) return 'That Stall has run out of stock.';
      if (state.avatar.status === 'riding') return 'Wait until the ride is over.';
      giveAvatar(state, stall.definition);
      return undefined;
    }
    case 'takeBite':
      return takeBite(state);
    case 'discardItem':
      return discardItem(state, command.place);
  }
}
