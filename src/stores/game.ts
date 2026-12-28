import { create } from 'zustand';
import type { AimGameName } from '../games/aiming.ts';
import type { RideCameraMode } from '../explore/ride-camera.ts';
import type { ParkSession } from '../session/park-session.ts';
import type { CrossingKind } from '../simulation/building/crossing.ts';
import type { LandAction } from '../simulation/building/land.ts';
import type { Buildable } from '../simulation/building/objects.ts';
import type { Product, TrackPiece } from '../simulation/content/schema.ts';
import { DEEPEST_PATH } from '../simulation/building/placement.ts';
import { MAX_LEVEL } from '../simulation/grid.ts';
import type { Rotation, Tile } from '../simulation/grid.ts';
import type { LayoutSnapshot, ReportSnapshot, Snapshot } from '../simulation/snapshot.ts';
import type { SeatChoice } from '../simulation/state.ts';
import type { ThoughtCount } from '../simulation/visitors/thoughts.ts';

export type ViewMode = 'build' | 'explore';

/** What the Player's next click or press of Enter does in build view. */
export type Tool =
  | { readonly kind: 'select' }
  | { readonly kind: 'place'; readonly item: Buildable }
  | { readonly kind: 'move'; readonly id: number }
  /** Chooses the corners that a Ride goes round. They are in `course` until it is finished. */
  | { readonly kind: 'route'; readonly id: number }
  | { readonly kind: 'path'; readonly path: 'path' | 'queue' }
  /** Draws a bridge or an underpass from one side of a track to the other. */
  | { readonly kind: 'crossing'; readonly over: CrossingKind }
  /** Chooses where the Avatar stands when explore mode starts. */
  | { readonly kind: 'avatar' }
  | { readonly kind: 'erase' }
  | { readonly kind: 'land'; readonly action: LandAction | 'lake' | 'fill' }
  /** Marks ground as part of a theme's zone. No theme takes it out of any zone. */
  | { readonly kind: 'zone'; readonly theme: string | null }
  /** Draws the area that one member of staff works in. */
  | { readonly kind: 'area'; readonly staff: number };

/** Something the Player has clicked on. Only one thing is selected at a time. */
export type Selection = { readonly kind: 'object' | 'visitor' | 'staff'; readonly id: number };

/** Heights are counted in levels from the ground. Only paths can go below it. */
export const levelLimits = (tool: Tool): { readonly least: number; readonly most: number } => ({
  least: tool.kind === 'path' ? -DEEPEST_PATH : 0,
  most: MAX_LEVEL,
});

/** What the train is doing right now, for the display during a ride. */
export interface RideReadout {
  readonly kilometresPerHour: number;
  readonly heightMetres: number;
  readonly gForce: number;
}

/** Something that the Avatar is close enough to use. */
export interface Nearby {
  readonly kind: 'attraction' | 'stall';
  readonly id: number;
  readonly name: string;
  readonly open: boolean;
  /** True for a Ride that has broken down. */
  readonly broken?: boolean;
  /** What a Stall sells. */
  readonly product?: Product;
  /** The mini-game that can be played there. */
  readonly game?: AimGameName | undefined;
  /** True if the Player can choose between the front and the back. */
  readonly hasEnds?: boolean;
}

export interface Notice {
  readonly text: string;
  readonly kind: 'problem' | 'news';
  /** Tells two notices with the same words apart. */
  readonly number: number;
}

export type DialogName =
  | 'settings'
  | 'report'
  | 'visitors'
  | 'staff'
  | 'research'
  | 'loans'
  | 'news'
  | 'events'
  | 'land'
  | 'panels'
  | 'game';

/** Interface state, plus the parts of the park that the interface shows. */
interface GameState {
  /** The park being played, or undefined on the title screen. */
  readonly session: ParkSession | undefined;
  readonly layout: LayoutSnapshot | undefined;
  readonly report: ReportSnapshot;
  /** What Visitors are thinking most. */
  readonly thoughts: readonly ThoughtCount[];
  /** A recent snapshot. It is kept a few times a second, which is enough for text. */
  readonly live: Snapshot | undefined;
  readonly view: ViewMode;
  readonly tool: Tool;
  readonly rotation: Rotation;
  /** Steps above the ground for whatever is built next. */
  readonly level: number;
  /** True to draw a path at the height of its first tile, for bridges and tunnels. */
  readonly keepLevel: boolean;
  readonly selection: Selection | undefined;
  /** The Coaster open in the track editor. */
  readonly editing: number | undefined;
  readonly nextPiece: TrackPiece;
  /** The corners of the route being drawn, as `PlacedRide.course` measures them. */
  readonly course: readonly Tile[];
  /** Why the current preview cannot be built, or undefined if it can. */
  readonly refusal: string | undefined;
  /** Where the keyboard cursor is in build view, in words, or undefined while the mouse is used. */
  readonly cursor: string | undefined;
  /** What the current preview would cost, in pennies. */
  readonly previewCost: number | undefined;
  readonly nearby: Nearby | undefined;
  readonly seat: SeatChoice;
  readonly rideCamera: RideCameraMode;
  readonly readout: RideReadout | undefined;
  /** True in photo mode, which hides everything but the park and its own panel. */
  readonly photo: boolean;
  readonly dialog: DialogName | undefined;
  /** The Stall and the game that the Player is playing there. */
  readonly playing: { readonly id: number; readonly game: AimGameName } | undefined;
  /** The score so far while the Avatar drives a Dodgem. */
  readonly bumps: { readonly score: number; readonly hits: number } | undefined;
  /** Newest last. */
  readonly notices: readonly Notice[];
  readonly saved: { readonly at: number; readonly problem: string | undefined } | undefined;
  /** True while the browser has taken the graphics card away, so that nothing can be drawn. */
  readonly isBlind: boolean;
  /** Why this park cannot be played, if it could not be opened. */
  readonly failed: string | undefined;
}

export const LEVEL_TRACK: TrackPiece = { kind: 'track', length: 9, turn: 0, slope: 0, bank: 0 };

const NOTHING: GameState = {
  session: undefined,
  layout: undefined,
  report: [],
  thoughts: [],
  live: undefined,
  view: 'build',
  tool: { kind: 'select' },
  rotation: 0,
  level: 0,
  keepLevel: false,
  selection: undefined,
  editing: undefined,
  nextPiece: LEVEL_TRACK,
  course: [],
  refusal: undefined,
  cursor: undefined,
  previewCost: undefined,
  nearby: undefined,
  seat: 'front',
  rideCamera: 'first-person',
  readout: undefined,
  photo: false,
  dialog: undefined,
  playing: undefined,
  bumps: undefined,
  notices: [],
  saved: undefined,
  isBlind: false,
  failed: undefined,
};

export const useGame = create<GameState>()(() => NOTHING);

/** Forgets everything about the last park. */
export const resetGame = (session?: ParkSession): void => useGame.setState({ ...NOTHING, session });

/** Any more than this would cover the park. */
const MOST_NOTICES = 3;
let told = 0;
export function tell(text: string, kind: Notice['kind'] = 'problem'): void {
  const notice = { text, kind, number: ++told };
  // The same words again replace the old ones, instead of piling up.
  const others = useGame.getState().notices.filter((other) => other.text !== text);
  useGame.setState({ notices: [...others, notice].slice(-MOST_NOTICES) });
}

export const dropNotice = (number: number): void =>
  useGame.setState(({ notices }) => ({
    notices: notices.filter((notice) => notice.number !== number),
  }));

/** The object that is selected, as opposed to a Visitor or a member of staff. */
export const selectedObject = ({ selection }: Pick<GameState, 'selection'>): number | undefined =>
  selection?.kind === 'object' ? selection.id : undefined;
