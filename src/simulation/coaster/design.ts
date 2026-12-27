import type { CoasterDesign, PlacedCoaster } from '../building/objects.ts';
import { TILE } from '../grid.ts';
import { layTrack, trackFigures } from './pieces.ts';
import type { TrackFigures, TrackLayout } from './pieces.ts';
import { styleOf } from './styles.ts';

export interface DesignFigures extends TrackFigures {
  /** The tiles that it covers from side to side, and from front to back, before it is turned. */
  readonly wide: number;
  readonly deep: number;
}

const tracks = new WeakMap<CoasterDesign['pieces'], TrackLayout>();

/** A design's track, laid from the middle of an empty park. */
export function designTrack({
  pieces,
  style,
}: Pick<CoasterDesign, 'pieces' | 'style'>): TrackLayout {
  let track = tracks.get(pieces);
  if (!track) {
    track = layTrack({ x: 0, z: 0, level: 0, rotation: 0 }, pieces, styleOf(style).build.base);
    tracks.set(pieces, track);
  }
  return track;
}

/** What the Player needs to know before choosing a design: its price and its size. */
export function designFigures(design: Pick<CoasterDesign, 'pieces' | 'style'>): DesignFigures {
  const track = designTrack(design);
  const spread = (axis: 'x' | 'z') => {
    const places = track.frames.map(({ position }) => position[axis]);
    // The train is a little wider than the line that it follows.
    return Math.ceil((Math.max(...places) - Math.min(...places) + 2) / TILE);
  };
  return {
    ...trackFigures(track, design.pieces, styleOf(design.style)),
    wide: spread('x'),
    deep: spread('z'),
  };
}

export const isFinished = ({ pieces }: Pick<CoasterDesign, 'pieces'>): boolean =>
  pieces[0]?.kind === 'station' && pieces.at(-1)?.kind === 'close';

/** Copies the design of a Coaster, so that nothing done to one can change the other. */
export function designOf({
  name,
  style,
  theme,
  station,
  price,
  pieces,
}: PlacedCoaster): CoasterDesign {
  return {
    name,
    style,
    theme,
    ...(station !== undefined && { station }),
    price,
    pieces: pieces.map((piece) => ({ ...piece })),
  };
}
