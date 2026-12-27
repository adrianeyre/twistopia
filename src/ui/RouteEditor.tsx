import { useMemo } from 'react';
import type { ParkSession } from '../session/park-session.ts';
import { costOf, nameOf } from '../simulation/building/objects.ts';
import { Occupancy } from '../simulation/building/occupancy.ts';
import { withRoute } from '../simulation/commands.ts';
import { rideDefinition } from '../simulation/content/catalogue.ts';
import { formatMoney, moneyProblem } from '../simulation/money.ts';
import { definitionFor } from '../simulation/rides/placed.ts';
import type { TrackKind } from '../simulation/rides/track-kinds.ts';
import { routeOf } from '../simulation/rides/transport.ts';
import { useGame } from '../stores/game.ts';
import { useInput } from '../stores/input.ts';
import { Figure } from './fields.tsx';
import { Keys } from './Keys.tsx';

/** What goes along each kind of way. Any other has trains. */
const CALLED: Partial<Record<TrackKind, string>> = {
  cable: 'Chairs',
  road: 'Cars',
  canal: 'Boats',
  tram: 'Trams',
  air: 'Airships',
};

/** Draws the way that a Ride goes round the park, one corner at a time. */
export function RouteEditor({ session }: { readonly session: ParkSession }) {
  const id = useGame(({ tool }) => (tool.kind === 'route' ? tool.id : undefined));
  const layout = useGame((state) => state.layout);
  const ride = layout?.objects.find((object) => object.id === id);
  const course = useGame((state) => state.course);
  const live = useGame((state) => state.live);
  const isTouch = useInput((state) => state.device === 'touch');
  const occupancy = useMemo(() => layout && new Occupancy(layout, id), [layout, id]);
  if (ride?.kind !== 'ride' || !occupancy || !live) return null;
  const usual = rideDefinition(ride.definition);
  const drawn = definitionFor({ ...ride, course });
  if (usual.engine !== 'transport' || drawn.engine !== 'transport') return null;

  const changed = withRoute(ride, course, occupancy);
  const cost = costOf({ ...ride, course }) - costOf(ride);
  const refusal =
    typeof changed === 'string' ? changed : cost > 0 ? moneyProblem(live, cost) : undefined;
  const { limits } = usual.motion;
  const { circuit, trains } = routeOf(drawn);
  const price =
    cost > 0
      ? `This costs ${formatMoney(cost)}.`
      : cost < 0
        ? `This gives ${formatMoney(-cost)} back.`
        : 'This costs nothing.';
  const stop = () => useGame.setState({ tool: { kind: 'select' } });

  const redraw = (button: HTMLElement, corners: typeof course) => {
    useGame.setState({ course: corners });
    // The keyboard goes back to the park, so that Enter adds a corner.
    button.blur();
  };

  return (
    <section className="card side" aria-label={`Route of ${nameOf(ride)}`}>
      <div className="row spread">
        <h2>{nameOf(ride)}</h2>
        <button type="button" className="quiet" onClick={stop}>
          Cancel
        </button>
      </div>
      <p className="help">
        {isTouch ? 'Tap' : 'Click'} the tiles where the route should turn, in order. It always joins
        up with the station.
      </p>
      <dl className="figures">
        <Figure name="Corners" value={`${course.length} of ${limits.corners}`} />
        <Figure
          name="Length"
          value={`${Math.round(circuit.length)} m of ${Math.round(limits.length)} m`}
        />
        <Figure name={CALLED[usual.motion.track.kind] ?? 'Trains'} value={trains} />
      </dl>
      <p data-testid="route" className={refusal ? 'refusal' : 'allowed'}>
        <span aria-hidden="true">{refusal ? '✕' : '✓'}</span> {refusal ?? price}
      </p>
      <div className="row">
        <button
          type="button"
          className="primary"
          disabled={refusal !== undefined}
          onClick={() => void session.build.finishRoute()}
        >
          Finish <Keys of="finish" />
        </button>
        <button
          type="button"
          disabled={course.length === 0}
          onClick={(event) => {
            session.build.removeCorner();
            event.currentTarget.blur();
          }}
        >
          Remove last corner <Keys of="remove" />
        </button>
      </div>
      <div className="row">
        <button type="button" onClick={(event) => redraw(event.currentTarget, [])}>
          Start again
        </button>
        <button type="button" onClick={(event) => redraw(event.currentTarget, usual.motion.course)}>
          Usual route
        </button>
      </div>
      {!isTouch && (
        <p className="help">
          With the keyboard, move with the arrow keys and press <Keys of="act" /> to add a corner.
        </p>
      )}
    </section>
  );
}
