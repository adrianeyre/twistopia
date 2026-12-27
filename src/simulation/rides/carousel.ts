import type { DefinitionFor } from '../content/schema.ts';
import { easedTravel } from './engine.ts';
import type { RideEngine } from './engine.ts';
import { GROUND, move, partAt, radians, seatAt, turn } from './frame.ts';
import type { Frame } from './frame.ts';

type Definition = DefinitionFor<'carousel'>;
type Row = Definition['motion']['rows'][number];

const TURN = Math.PI * 2;
/** What a row uses if it does not say which mounts it wants. */
const FIRST_THREE = [0, 1, 2];

/** How far the deck has turned, in radians. It turns to the left, so riders pass clockwise. */
export function deckAngle({ motion, duration }: Definition, seconds: number): number {
  const share =
    easedTravel(seconds, duration, motion.easeSeconds) / (duration - motion.easeSeconds);
  return share * motion.turns * TURN;
}

/** Something to ride on: an animal that carries one person, or a bench for a few. */
interface Mount {
  readonly row: Row;
  readonly part: string;
  /** The place round the deck before it turns, in radians. */
  readonly angle: number;
  readonly saddleHeight: number;
  /** Starts neighbouring mounts at different heights. */
  readonly phase: number;
  /** The parts that roll along with it, in the order that the row lists them. */
  readonly rolls: readonly string[];
}

interface Layout {
  readonly mounts: readonly Mount[];
  /** Which mount each seat is on, and how far to the right of its middle. */
  readonly seats: readonly { readonly mount: Mount; readonly right: number }[];
}

const layoutOf = (() => {
  const known = new WeakMap<Definition, Layout>();
  return (definition: Definition): Layout => {
    let layout = known.get(definition);
    if (!layout) {
      const { rows, deckHeight } = definition.motion;
      const mounts = rows.flatMap((row, rowIndex) => {
        const { shapes = FIRST_THREE, swell, rolls = [] } = row;
        return Array.from({ length: row.seats }, (_, index) => ({
          row,
          part: `mount-${shapes[index % shapes.length]}`,
          angle: ((index + row.offset) / row.seats) * TURN,
          saddleHeight: deckHeight + row.saddleHeight,
          phase: ((swell ? (index / row.seats) * swell : (index % 3) / 3) + rowIndex / 2) * TURN,
          rolls: rolls.map((roll) => `roll-${roll.shapes[index % roll.shapes.length]}`),
        }));
      });
      const seats = mounts.flatMap((mount) => {
        const { riders, width } = mount.row.bench ?? { riders: 1, width: 0 };
        return Array.from({ length: riders }, (_, index) => ({
          mount,
          right: ((index + 0.5) / riders - 0.5) * width,
        }));
      });
      layout = { mounts, seats };
      known.set(definition, layout);
    }
    return layout;
  };
})();

/** Where a mount is, and where its pole is if it tilts. The frame's -Z is the way it travels. */
function placeOf(mount: Mount, turned: number): { mount: Frame; pole: Frame | undefined } {
  const { row, saddleHeight } = mount;
  const angle = mount.angle + turned;
  // The rods are geared to the deck, so the mounts slow down and stop with it.
  const cycle = turned * row.risesPerTurn + mount.phase;
  const height = saddleHeight + Math.sin(cycle) * row.rise;
  // At an angle of 0, a mount travels towards +X.
  const level = turn(move(turn(GROUND, 'y', angle), 0, height, row.radius), 'y', -Math.PI / 2);
  if (!row.tilt) return { mount: level, pole: undefined };
  const { degrees, pole } = row.tilt;
  const middle = move(level, 0, 0, -pole);
  const tilted = turn(middle, 'x', radians(degrees) * Math.cos(cycle));
  return { mount: move(tilted, 0, 0, pole), pole: middle };
}

/** Everything that rolls along with a mount. */
function rollsOf({ row, rolls }: Mount, mount: Frame, turned: number) {
  return (row.rolls ?? []).map(({ radius, ahead, below }, index) => {
    // A whole number for each turn of the deck, so that it stops as it started.
    const turns = Math.max(1, Math.round(row.radius / radius));
    return partAt(
      rolls[index] as string,
      turn(move(mount, 0, -below, -ahead), 'x', -turned * turns),
    );
  });
}

export const carousel: RideEngine<'carousel'> = {
  flow: 'together',
  interval: () => 0,
  seats: (definition) => layoutOf(definition).seats.length,
  duration: ({ duration }) => duration,

  seatPose(definition, seat, seconds) {
    const place = layoutOf(definition).seats[seat];
    if (!place) throw new Error(`${definition.name} has no seat ${seat}`);
    const { mount } = placeOf(place.mount, deckAngle(definition, seconds));
    return seatAt(move(mount, place.right, 0, 0), place.mount.row.bench ? 'sit' : 'astride');
  },

  parts(definition, seconds) {
    const turned = deckAngle(definition, seconds);
    return [
      partAt('deck', turn(move(GROUND, 0, definition.motion.deckHeight, 0), 'y', turned)),
      ...layoutOf(definition).mounts.flatMap((each) => {
        const { mount, pole } = placeOf(each, turned);
        return [
          partAt(each.part, mount),
          ...(pole ? [partAt('pole', pole)] : []),
          ...rollsOf(each, mount, turned),
        ];
      }),
    ];
  },

  problems({ motion, duration }) {
    const problems: string[] = [];
    if (motion.easeSeconds * 2 > duration)
      problems.push('easeSeconds leaves no time at full speed');
    for (const { rise, saddleHeight, space, radius, seats, tilt, rolls = [] } of motion.rows) {
      if (rise >= saddleHeight) problems.push('a mount would pass through the deck');
      if (rolls.some((roll) => saddleHeight - rise - roll.below - roll.radius < -1e-6))
        problems.push('a wheel would pass through the deck');
      if (!space) continue;
      // Tilting lowers whichever end is dipping.
      const dip = tilt ? Math.sin(radians(tilt.degrees)) * (space.length / 2 + tilt.pole) : 0;
      if (saddleHeight - rise - space.below - dip < 0.02)
        problems.push('a mount would pass through the deck');
      // The gap is smallest along the edge nearest the middle.
      if (2 * (radius - space.width / 2) * Math.sin(Math.PI / seats) < space.length)
        problems.push('two mounts in a row would touch');
      const crowded = motion.rows.some(
        (other) =>
          other.space &&
          other.radius < radius &&
          radius - other.radius < (space.width + other.space.width) / 2,
      );
      if (crowded) problems.push('two rows of mounts would touch');
    }
    return problems;
  },
};
