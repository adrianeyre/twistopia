import {
  blueprint,
  facilityDefinition,
  rideDefinition,
  sceneryDefinition,
  stallDefinition,
} from '../content/catalogue.ts';
import type { CoasterTheme, TrackPiece } from '../content/schema.ts';
import { STATION_LENGTH, layTrack, pieceCosts, trackFigures } from '../coaster/pieces.ts';
import type { TrackLayout } from '../coaster/pieces.ts';
import { seatsPerTrain, styleOf } from '../coaster/styles.ts';
import type { CoasterStyleName } from '../coaster/styles.ts';
import type { TestReport } from '../coaster/limits.ts';
import type { Ratings } from '../coaster/ratings.ts';
import {
  LEVEL_HEIGHT,
  TILE,
  footprint,
  localTile,
  rotateFlat,
  spotMiddle,
  tileMiddle,
} from '../grid.ts';
import type { Size, Spot, Tile } from '../grid.ts';
import { definitionFor } from '../rides/placed.ts';
import { routeCost } from '../rides/transport.ts';
import type { Vector } from '../vector.ts';

interface Placed extends Spot {
  readonly id: number;
}

interface Trading {
  readonly open: boolean;
  /** Pennies. */
  readonly price: number;
}

/** How often mechanics inspect a Ride, in days. 0 means never. */
interface Inspected {
  readonly inspectEvery: number;
}

export interface PlacedRide extends Placed, Trading, Inspected {
  readonly kind: 'ride';
  readonly definition: string;
  /**
   * The corners of the route that the Player has set, for a Ride that travels round the park. They
   * are measured in tiles from the Ride's own first tile, before it is turned.
   */
  readonly course?: readonly Tile[];
}
export interface PlacedStall extends Placed, Trading {
  readonly kind: 'stall';
  readonly definition: string;
  /** How many of its product each delivery fills it up to. */
  readonly stock: number;
}
/** Toilets, benches, bins, maps and first aid. They are free to use and always open. */
export interface PlacedFacility extends Placed {
  readonly kind: 'facility';
  readonly definition: string;
}
export interface PlacedScenery extends Placed {
  readonly kind: 'scenery';
  readonly definition: string;
}
/** `x` and `z` name the tile where the track begins. */
export interface PlacedCoaster extends Placed, Trading, Inspected {
  readonly kind: 'coaster';
  readonly name: string;
  readonly style: CoasterStyleName;
  /** The Blueprint that its train, station and track look like, however its track is changed. */
  readonly theme: string;
  /** The Blueprint that its station comes from, where the Player chose another one. */
  readonly station?: string;
  /** The Coaster's own copy. Changing it never changes a Blueprint. */
  readonly pieces: readonly TrackPiece[];
  /** The result of the last test run, or null if the track has changed since. */
  readonly test: TestReport | null;
}

/** Everything about a Coaster that lets it be built again somewhere else. */
export type CoasterDesign = Pick<
  PlacedCoaster,
  'name' | 'style' | 'theme' | 'station' | 'price' | 'pieces'
>;

/** Objects are replaced when they change, never altered, so a copy of one can be kept for undo. */
export type PlacedObject =
  PlacedRide | PlacedStall | PlacedFacility | PlacedScenery | PlacedCoaster;
export type Attraction = PlacedRide | PlacedCoaster;

export const isAttraction = (object: PlacedObject): object is Attraction =>
  object.kind === 'ride' || object.kind === 'coaster';

/** What the Player can pick from the build menu. */
export type Buildable =
  | { readonly kind: 'ride' | 'stall' | 'facility' | 'scenery'; readonly definition: string }
  | { readonly kind: 'blueprint'; readonly definition: string }
  /** A Blueprint that the Player saved. The park has never seen it, so the whole design comes too. */
  | { readonly kind: 'saved-blueprint'; readonly design: CoasterDesign }
  | { readonly kind: 'new-coaster'; readonly style: CoasterStyleName };

export function definitionOf(
  object: Pick<Exclude<PlacedObject, PlacedCoaster>, 'kind' | 'definition'>,
) {
  if (object.kind === 'ride') return rideDefinition(object.definition);
  if (object.kind === 'stall') return stallDefinition(object.definition);
  if (object.kind === 'facility') return facilityDefinition(object.definition);
  return sceneryDefinition(object.definition);
}

export const nameOf = (object: PlacedObject): string =>
  object.kind === 'coaster' ? object.name : definitionOf(object).name;

export const coasterThemeOf = ({ theme }: Pick<PlacedCoaster, 'theme'>): CoasterTheme =>
  blueprint(theme).theme;

/** The name of the model for a Coaster's station. */
export const stationModelOf = ({
  theme,
  station = theme,
}: Pick<PlacedCoaster, 'theme' | 'station'>): string => blueprint(station).theme.station;

const layouts = new WeakMap<PlacedCoaster, TrackLayout>();
/** The Coaster's track in the park. Worked out once for each version of the Coaster. */
export function trackOf(coaster: PlacedCoaster): TrackLayout {
  let layout = layouts.get(coaster);
  if (!layout) {
    layout = layTrack(coaster, coaster.pieces, styleOf(coaster.style).build.base);
    layouts.set(coaster, layout);
  }
  return layout;
}

export function costOf(object: PlacedObject): number {
  if (object.kind === 'ride') {
    const [usual, own] = [rideDefinition(object.definition), definitionFor(object)];
    const hasRoute = usual.engine === 'transport' && own.engine === 'transport' && own !== usual;
    return usual.cost + (hasRoute ? routeCost(own, usual) : 0);
  }
  if (object.kind !== 'coaster') return definitionOf(object).cost;
  return pieceCosts(trackOf(object), object.pieces, styleOf(object.style)).reduce(
    (sum, cost) => sum + cost,
    0,
  );
}

/** For each day that it is open. */
export function runningCostOf(object: PlacedObject): number {
  if (object.kind === 'scenery') return 0;
  if (object.kind !== 'coaster') {
    if (object.kind === 'facility') return facilityDefinition(object.definition).runningCost;
    return object.kind === 'ride'
      ? rideDefinition(object.definition).runningCost
      : stallDefinition(object.definition).runningCost;
  }
  return trackFigures(trackOf(object), object.pieces, styleOf(object.style)).runningCost;
}

const UNRATED: Ratings = { excitement: 0, intensity: 0, nausea: 0 };

/** A Coaster has no ratings until it passes a test run. */
export function ratingsOf(object: Attraction): Ratings {
  if (object.kind === 'ride') return rideDefinition(object.definition);
  const ratings = object.test?.ratings;
  if (!ratings) return UNRATED;
  const { excitement, intensity, nausea } = ratings;
  return { excitement: excitement.score, intensity: intensity.score, nausea: nausea.score };
}

export const capacityOf = (object: Attraction): number =>
  object.kind === 'ride'
    ? rideDefinition(object.definition).capacity
    : seatsPerTrain(styleOf(object.style));

/** The station: a lane of track with a platform to its right. */
const STATION_TILES = STATION_LENGTH / TILE;
export const STATION_HEIGHT = 5.4;

/** Finds a tile by counting to the right of, and ahead of, the tile where the track begins. */
export function stationTile(coaster: Spot, right: number, ahead: number): Tile {
  const { x, z } = rotateFlat(right, -ahead, coaster.rotation);
  return { x: coaster.x + x, z: coaster.z + z };
}

export const hasStation = ({ pieces }: PlacedCoaster): boolean => pieces[0]?.kind === 'station';

export const stationTiles = (coaster: PlacedCoaster): Tile[] =>
  hasStation(coaster)
    ? Array.from({ length: STATION_TILES * 2 }, (_, index) =>
        stationTile(coaster, index % 2, Math.floor(index / 2)),
      )
    : [];

/**
 * The tiles an object stands on. A Coaster's track is not included, as it may pass overhead. Fences
 * and queue decorations share their tile, so they stand on none.
 */
export function groundTiles(object: PlacedObject): Tile[] {
  if (object.kind === 'coaster') return stationTiles(object);
  if (object.kind === 'scenery' && sceneryDefinition(object.definition).placing !== 'ground') {
    return [];
  }
  return footprint(object, definitionOf(object).size);
}

export interface Doorway {
  /** The tile just outside, which the Player joins to a path. */
  readonly tile: Tile;
  /** The gate itself, on the object's edge. */
  readonly gate: Vector;
}

function doorway(object: Spot, tile: Tile, inside: Tile): Doorway {
  const [a, b] = [tileMiddle(tile), tileMiddle(inside)];
  return {
    tile,
    gate: { x: (a.x + b.x) / 2, y: object.level * LEVEL_HEIGHT, z: (a.z + b.z) / 2 },
  };
}

function rideDoorway(object: Spot, size: Size, tile: Tile): Doorway {
  const inside = {
    x: Math.min(size.width - 1, Math.max(0, tile.x)),
    z: Math.min(size.depth - 1, Math.max(0, tile.z)),
  };
  return doorway(object, localTile(object, size, tile), localTile(object, size, inside));
}

export interface Doorways {
  readonly entrance: Doorway;
  readonly exit: Doorway;
}

/** A Coaster without a station has nowhere to get on. */
export function doorwaysOf(object: Attraction): Doorways | undefined {
  if (object.kind === 'ride') {
    const { size, entrance, exit } = rideDefinition(object.definition);
    return {
      entrance: rideDoorway(object, size, entrance),
      exit: rideDoorway(object, size, exit),
    };
  }
  if (!hasStation(object)) return undefined;
  const at = (ahead: number) =>
    doorway(object, stationTile(object, 2, ahead), stationTile(object, 1, ahead));
  return { entrance: at(1), exit: at(4) };
}

/** Stalls and Facilities face +Z before they are turned. */
export function counterOf(stall: PlacedStall | PlacedFacility): Doorway {
  const { size } = definitionOf(stall);
  return rideDoorway(stall, size, { x: 0, z: size.depth });
}

/** The middle of an object, for cameras and labels. */
export function middleOf(object: PlacedObject): Vector {
  if (object.kind !== 'coaster') return spotMiddle(object, definitionOf(object).size);
  const { frames } = trackOf(object);
  const sum = frames.reduce(
    (total, { position }) => ({ x: total.x + position.x, z: total.z + position.z }),
    { x: 0, z: 0 },
  );
  return { x: sum.x / frames.length, y: 0, z: sum.z / frames.length };
}

/** Days between inspections of a new Ride. */
export const USUAL_INSPECTION = 15;

export function createObject(id: number, item: Buildable, spot: Spot): PlacedObject {
  const place = { id, x: spot.x, z: spot.z, level: spot.level, rotation: spot.rotation };
  switch (item.kind) {
    case 'ride':
      return {
        ...place,
        kind: 'ride',
        definition: item.definition,
        open: false,
        price: rideDefinition(item.definition).price,
        inspectEvery: USUAL_INSPECTION,
      };
    case 'stall':
      return {
        ...place,
        kind: 'stall',
        definition: item.definition,
        open: true,
        price: stallDefinition(item.definition).product.price,
        stock: stallDefinition(item.definition).product.stock,
      };
    case 'facility':
      return { ...place, kind: 'facility', definition: facilityDefinition(item.definition).id };
    case 'scenery':
      return { ...place, kind: 'scenery', definition: sceneryDefinition(item.definition).id };
    case 'blueprint':
    case 'saved-blueprint': {
      const design = item.kind === 'blueprint' ? blueprint(item.definition) : item.design;
      const { name, style, price, pieces } = design;
      // A supplied Blueprint has a theme of its own, which other designs refer to by its ID.
      const theme = item.kind === 'blueprint' ? item.definition : item.design.theme;
      const station = item.kind === 'blueprint' ? undefined : item.design.station;
      return {
        ...place,
        kind: 'coaster',
        name,
        style,
        theme,
        ...(station !== undefined && { station }),
        pieces: pieces.map((piece) => ({ ...piece })),
        open: false,
        price,
        test: null,
        inspectEvery: USUAL_INSPECTION,
      };
    }
    case 'new-coaster':
      return {
        ...place,
        kind: 'coaster',
        name: `${styleOf(item.style).name} ${id}`,
        style: item.style,
        theme: styleOf(item.style).theme,
        pieces: [{ kind: 'station', length: STATION_LENGTH, turn: 0, slope: 0, bank: 0 }],
        open: false,
        test: null,
        price: styleOf(item.style).price,
        inspectEvery: USUAL_INSPECTION,
      };
  }
}
