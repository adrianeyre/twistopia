import { useState } from 'react';
import type { ParkSession } from '../session/park-session.ts';
import {
  capacityOf,
  isAttraction,
  nameOf,
  ratingsOf,
  runningCostOf,
} from '../simulation/building/objects.ts';
import type {
  Attraction,
  PlacedCoaster,
  PlacedFacility,
  PlacedObject,
  PlacedRide,
  PlacedStall,
} from '../simulation/building/objects.ts';
import { isFinished } from '../simulation/coaster/design.ts';
import type { RatingName } from '../simulation/coaster/ratings.ts';
import { facilityDefinition, stallDefinition } from '../simulation/content/catalogue.ts';
import { formatMoney } from '../simulation/money.ts';
import { RELIABILITY } from '../simulation/rides/reliability.ts';
import { wayOf } from '../simulation/rides/way.ts';
import { takesRubbish } from '../simulation/services.ts';
import { DELIVERY_EVERY, MOST_STOCK, restockCost } from '../simulation/stalls.ts';
import type { AttractionSnapshot } from '../simulation/snapshot.ts';
import { selectedObject, useGame } from '../stores/game.ts';
import { SaveBlueprintDialog } from './BlueprintDialogs.tsx';
import { StaffPanel, VisitorPanel } from './PersonPanel.tsx';
import { PriceField } from './PriceField.tsx';
import { Figure, Slider } from './fields.tsx';
import { Keys } from './Keys.tsx';

interface PanelProps<T = PlacedObject> {
  readonly session: ParkSession;
  readonly object: T;
}

/** Everything about whatever the Player has selected. */
export function SelectionPanel({ session }: { readonly session: ParkSession }) {
  const selection = useGame((state) => state.selection);
  if (selection?.kind === 'visitor') return <VisitorPanel session={session} id={selection.id} />;
  if (selection?.kind === 'staff') return <StaffPanel session={session} id={selection.id} />;
  return <ObjectPanel session={session} />;
}

function ObjectPanel({ session }: { readonly session: ParkSession }) {
  const object = useGame((state) =>
    state.layout?.objects.find(({ id }) => id === selectedObject(state)),
  );
  const warnings = useGame((state) => state.layout?.warnings[selectedObject(state) ?? -1]);
  const isMoving = useGame(({ tool }) => tool.kind === 'move' || tool.kind === 'place');
  if (!object || isMoving) return null;
  return (
    <section className="card side" aria-label={nameOf(object)}>
      <div className="row spread">
        <h2>{nameOf(object)}</h2>
        <button type="button" className="quiet" onClick={() => session.select(undefined)}>
          Close
        </button>
      </div>
      {warnings?.map((warning) => (
        <p key={warning} className="warning">
          <span aria-hidden="true">!</span> {warning}
        </p>
      ))}
      {object.kind === 'coaster' && (
        <CoasterTools key={object.id} session={session} object={object} />
      )}
      {object.kind === 'ride' && <RouteTools session={session} object={object} />}
      {isAttraction(object) && <AttractionFigures object={object} />}
      {isAttraction(object) && <Inspections session={session} object={object} />}
      {object.kind === 'stall' && <StallFigures session={session} object={object} />}
      {object.kind === 'facility' && <FacilityFigures object={object} />}
      {object.kind !== 'scenery' && object.kind !== 'facility' && (
        <>
          <PriceField
            label={object.kind === 'stall' ? 'Price' : 'Ticket price'}
            price={object.price}
            onChange={(price) => void session.send({ type: 'setPrice', id: object.id, price })}
          />
          <div className="row">
            <button
              type="button"
              className="primary"
              onClick={() =>
                void session.send({ type: 'setOpen', id: object.id, open: !object.open })
              }
            >
              {object.open ? 'Close' : 'Open'}
            </button>
            <button type="button" onClick={() => session.visit(object.id)}>
              Walk here
            </button>
          </div>
        </>
      )}
      <div className="row">
        <button type="button" onClick={() => session.build.beginMove(object.id)}>
          Move <Keys of="move" />
        </button>
        <button
          type="button"
          className="danger"
          onClick={() => void session.deleteObject(object.id)}
        >
          Delete
        </button>
      </div>
    </section>
  );
}

function activityOf(object: Attraction, now: AttractionSnapshot | undefined): string {
  if (now?.phase === 'broken') return 'Broken down';
  if (now?.phase === 'inspecting') return 'Being inspected';
  if (now?.phase === 'testing') return 'Test run';
  if (!object.open) return 'Closed';
  if (now?.phase === 'running') return 'Running';
  return now?.phase === 'unloading' ? 'Letting riders off' : 'Letting riders on';
}

const waitText = (seconds: number): string =>
  seconds < 5 ? 'None' : seconds < 60 ? `${seconds} s` : `${(seconds / 60).toFixed(1)} min`;

const RATING_WORDS: readonly (readonly [RatingName, string])[] = [
  ['excitement', 'Excitement'],
  ['intensity', 'Intensity'],
  ['nausea', 'Nausea'],
];

function AttractionFigures({ object }: { readonly object: Attraction }) {
  const now = useGame(({ live }) => live?.attractions.find(({ id }) => id === object.id));
  const ratings = ratingsOf(object);
  const tested = object.kind === 'coaster' ? object.test?.ratings : undefined;
  const isRated = object.kind === 'ride' || Boolean(tested);
  return (
    <>
      <dl className="figures">
        <Figure name="Now" value={activityOf(object, now)} />
        <Figure name="Riders" value={`${now?.riders.length ?? 0} of ${capacityOf(object)}`} />
        <Figure name="In the queue" value={now?.queued ?? 0} />
        <Figure name="Expected queue time" value={object.open ? waitText(now?.wait ?? 0) : '–'} />
        <Figure name="Rides given" value={now?.cycles ?? 0} />
        <Figure name="Put off by the price" value={now?.refused ?? 0} />
        {RATING_WORDS.map(([rating, name]) => (
          <Figure
            key={rating}
            name={name}
            value={isRated ? ratings[rating].toFixed(1) : 'Not tested'}
          />
        ))}
        <Figure name="Running cost" value={`${formatMoney(runningCostOf(object))} a day`} />
      </dl>
      {tested && (
        <details>
          <summary>Why these ratings?</summary>
          <dl className="reasons">
            {RATING_WORDS.map(([rating, name]) => (
              <div key={rating}>
                <dt>
                  {name} {tested[rating].score.toFixed(1)}
                </dt>
                {tested[rating].reasons.map((reason) => (
                  <dd key={reason}>{reason}</dd>
                ))}
              </div>
            ))}
          </dl>
        </details>
      )}
    </>
  );
}

/** How well a Ride is holding up, and how often a mechanic looks at it. */
function Inspections({ session, object }: PanelProps<Attraction>) {
  const now = useGame(({ live }) => live?.attractions.find(({ id }) => id === object.id));
  const hasMechanic = useGame(({ live }) => live?.staff.some(({ role }) => role === 'mechanic'));
  if (!now) return null;
  const { phase, reliability, breakdowns, inspectedDaysAgo } = now;
  return (
    <>
      {phase === 'broken' && (
        <p className="warning">
          <span aria-hidden="true">!</span>{' '}
          {hasMechanic
            ? 'This has broken down. A mechanic will come to repair it.'
            : 'This has broken down. Hire a mechanic to repair it.'}
        </p>
      )}
      <dl className="figures">
        <Figure name="Reliability" value={`${Math.round(reliability)}%`} />
        <Figure name="Breakdowns" value={breakdowns} />
        <Figure
          name="Last inspected"
          value={inspectedDaysAgo === 0 ? 'Today' : `${inspectedDaysAgo} days ago`}
        />
      </dl>
      <label className="row spread">
        Inspect
        <select
          value={object.inspectEvery}
          onChange={(event) =>
            void session.send({
              type: 'setInspections',
              id: object.id,
              days: Number(event.currentTarget.value),
            })
          }
        >
          {RELIABILITY.intervals.map((days) => (
            <option key={days} value={days}>
              {days === 0 ? 'Never' : `Every ${days} days`}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}

function StallFigures({ session, object }: PanelProps<PlacedStall>) {
  const now = useGame(({ live }) => live?.stalls.find(({ id }) => id === object.id));
  const { product } = stallDefinition(object.definition);
  const isGame = product.kind === 'game';
  const { stock = 0, takings = 0, costs = 0 } = now ?? {};
  const delivery = restockCost(object, { stock });
  return (
    <>
      {stock === 0 && (
        <p className="warning">
          <span aria-hidden="true">!</span> There is nothing left to {isGame ? 'win' : 'sell'}.
        </p>
      )}
      <dl className="figures">
        <Figure name="Now" value={object.open ? 'Open' : 'Closed'} />
        <Figure name={isGame ? 'Prize' : 'Sells'} value={product.name} />
        {isGame && <Figure name="Chance to win" value={`${Math.round(product.chance * 100)}%`} />}
        <Figure name={isGame ? 'Prizes in stock' : 'In stock'} value={stock} />
        <Figure name={isGame ? 'Games played' : 'Sold'} value={now?.sold ?? 0} />
        <Figure name="Sales" value={formatMoney(takings)} />
        <Figure name="Profit" value={formatMoney(takings - costs)} />
        <Figure name="In the queue" value={now?.queued ?? 0} />
        <Figure name="Passed by this month" value={now?.passed ?? 0} />
        <Figure name="Put off by the price" value={now?.refused ?? 0} />
        <Figure
          name={isGame ? 'Each prize costs you' : 'Each one costs you'}
          value={formatMoney(product.cost)}
        />
        <Figure name="Running cost" value={`${formatMoney(runningCostOf(object))} a day`} />
      </dl>
      <Slider
        label="Stock level"
        text={`Fill up to ${object.stock}`}
        value={object.stock}
        min={0}
        max={MOST_STOCK}
        step={5}
        onChange={(level) =>
          void session.send({ type: 'setStock', id: object.id, stock: Math.round(level) })
        }
      />
      <button
        type="button"
        // A delivery can fill it while somebody is on this button, and a disabled one loses them.
        aria-disabled={delivery === 0}
        onClick={() => {
          if (delivery > 0) void session.send({ type: 'restock', id: object.id });
        }}
      >
        {delivery === 0 ? 'Fully stocked' : `Restock now for ${formatMoney(delivery)}`}
      </button>
      <p className="help">
        A delivery also comes every {DELIVERY_EVERY} days while the Stall is open.
      </p>
    </>
  );
}

function FacilityFigures({ object }: { readonly object: PlacedFacility }) {
  const now = useGame(({ live }) => live?.facilities.find(({ id }) => id === object.id));
  const { serves, capacity, description } = facilityDefinition(object.definition);
  return (
    <>
      <p className="help">{description}</p>
      <dl className="figures">
        {takesRubbish(serves) ? (
          <Figure name="Rubbish inside" value={now?.rubbish ?? 0} />
        ) : (
          <Figure name="Using it now" value={`${now?.using ?? 0} of ${capacity}`} />
        )}
        <Figure name="Times used" value={now?.used ?? 0} />
        <Figure name="Running cost" value={`${formatMoney(runningCostOf(object))} a day`} />
      </dl>
    </>
  );
}

/** For a Ride that travels round the park. */
function RouteTools({ session, object }: PanelProps<PlacedRide>) {
  const way = wayOf(object);
  if (!way) return null;
  return (
    <div className="row spread">
      <span>Route: {Math.round(way.route.circuit.length)} m</span>
      <button type="button" onClick={() => session.build.beginRoute(object.id)}>
        Edit route
      </button>
    </div>
  );
}

function CoasterTools({ session, object }: PanelProps<PlacedCoaster>) {
  const [name, setName] = useState(object.name);
  const [isSaving, setSaving] = useState(false);
  const canSave = isFinished(object);
  const finish = () => {
    if (name.trim() === '') setName(object.name);
    else if (name.trim() !== object.name)
      void session.send({ type: 'rename', id: object.id, name });
  };
  return (
    <>
      <label className="field">
        Name
        <input
          maxLength={40}
          value={name}
          onChange={(event) => setName(event.currentTarget.value)}
          onBlur={finish}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
          }}
        />
      </label>
      <TestRun session={session} object={object} />
      <button
        type="button"
        onClick={() => {
          useGame.setState({ editing: object.id, tool: { kind: 'select' } });
          session.build.show(object.id, Infinity);
        }}
      >
        Edit track
      </button>
      <button type="button" disabled={!canSave} onClick={() => setSaving(true)}>
        Save as a Blueprint
      </button>
      {!canSave && <p className="help">Close the circuit before you save it as a Blueprint.</p>}
      {isSaving && <SaveBlueprintDialog coaster={object} onClose={() => setSaving(false)} />}
    </>
  );
}

/** Starts a test run, and lists what it found. The numbers match the signs in the 3D view. */
export function TestRun({ session, object }: PanelProps<PlacedCoaster>) {
  const isTesting = useGame(
    ({ live }) => live?.attractions.find(({ id }) => id === object.id)?.phase === 'testing',
  );
  const { test } = object;
  return (
    <div className="test">
      <div className="row spread">
        <span data-testid="test-result">
          {isTesting
            ? 'Test run under way…'
            : !test
              ? 'Needs a test run before it can open.'
              : test.passed
                ? '✓ Passed its test run.'
                : `✕ ${test.problems.length} ${test.problems.length === 1 ? 'problem' : 'problems'} to fix.`}
        </span>
        <button
          type="button"
          disabled={isTesting}
          onClick={() => void session.send({ type: 'testCoaster', id: object.id })}
        >
          Test run
        </button>
      </div>
      {test && test.problems.length > 0 && (
        <ol className="problems">
          {test.problems.map((problem) => (
            <li key={`${problem.rule} ${problem.from}`}>
              {problem.explanation}{' '}
              <button
                type="button"
                className="small"
                onClick={() => session.build.show(object.id, (problem.from + problem.to) / 2)}
              >
                Show
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
