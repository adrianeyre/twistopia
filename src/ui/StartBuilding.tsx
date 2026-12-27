import type { ParkSession } from '../session/park-session.ts';
import type { PlacedCoaster } from '../simulation/building/objects.ts';
import { startBuildingsFor } from '../simulation/coaster/stations.ts';
import { Picture } from './Picture.tsx';

/** Chooses the building that a Coaster starts from. It opens by itself for a new Coaster. */
export function StartBuilding({
  session,
  coaster,
}: {
  readonly session: ParkSession;
  readonly coaster: PlacedCoaster;
}) {
  const { theme, style, station = theme, pieces } = coaster;
  const buildings = startBuildingsFor({ style, theme });
  const chosen = buildings.find(({ id }) => id === station);
  return (
    <details className="start-buildings" open={pieces.length <= 1}>
      <summary>Start building: {chosen?.name}</summary>
      <ul>
        {buildings.map(({ id, name, isOwn }) => (
          <li key={id}>
            <button
              type="button"
              aria-pressed={id === station}
              onClick={() => void session.send({ type: 'setStation', id: coaster.id, station: id })}
            >
              <Picture
                of={
                  isOwn
                    ? { kind: 'place', item: { kind: 'blueprint', definition: id } }
                    : { kind: 'station', station: id }
                }
              />
              {name}
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}
