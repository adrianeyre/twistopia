import { BLUEPRINTS, blueprint } from '../content/catalogue.ts';
import { styleOf } from './styles.ts';
import type { CoasterStyle, CoasterStyleName } from './styles.ts';

/** A building that a Coaster of the Player's own can start from. */
export interface StartBuilding {
  /** The Blueprint whose station it is. */
  readonly id: string;
  readonly name: string;
}

/** The ones to choose from. Most have no name over the door, so that they suit any Coaster. */
export const START_BUILDINGS: readonly StartBuilding[] = [
  { id: 'timber-fang', name: 'Timber lodge' },
  { id: 'silver-comet', name: 'Silver terminal' },
  { id: 'gold-gulch', name: 'Mine depot' },
  { id: 'cannon-run', name: 'Castle wall' },
  { id: 'barnstormer', name: 'Red barn' },
  { id: 'caterpillar-capers', name: 'Leafy garden' },
  { id: 'bumble-loop', name: 'Beehive' },
  { id: 'pips-express', name: 'Striped awning' },
  { id: 'crystal-cavern', name: 'Crystal cave' },
  { id: 'monsoon', name: 'Jungle hut' },
  { id: 'vortex-peak', name: 'Snowy chalet' },
  { id: 'skyline-fury', name: 'City rooftops' },
  { id: 'slingshot-nova', name: 'Starry night' },
  { id: 'pulse', name: 'Neon club' },
  // These hold up the track, for trains that hang from it.
  { id: 'night-talon', name: 'Midnight manor' },
  { id: 'sky-manta', name: 'Coral reef' },
  { id: 'dragon-drift', name: 'Dragon pagoda' },
  { id: 'hanging-hydra', name: 'Serpent hut' },
  { id: 'gravity-thief', name: 'Grand bank' },
  { id: 'zephyr', name: 'Cloud pavilion' },
];

/** How high the track is in the station. */
const railsAt = (style: CoasterStyleName): number => {
  const { build }: CoasterStyle = styleOf(style);
  return build.base ?? 0;
};

/** True if a building was made for trains that sit on the rails, or hang from them, as this does. */
export const suitsStyle = (station: string, style: CoasterStyleName): boolean =>
  BLUEPRINTS.some(({ id }) => id === station) &&
  railsAt(blueprint(station).style) === railsAt(style);

/** What a Coaster can start from. A Blueprint's own station comes first if it is not in the list. */
export function startBuildingsFor({
  style,
  theme,
}: {
  readonly style: CoasterStyleName;
  readonly theme: string;
}): (StartBuilding & { readonly isOwn?: true })[] {
  const list = START_BUILDINGS.filter(({ id }) => suitsStyle(id, style));
  return list.some(({ id }) => id === theme)
    ? list
    : [{ id: theme, name: `${blueprint(theme).name} station`, isOwn: true }, ...list];
}
