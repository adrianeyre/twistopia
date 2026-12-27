import type { ParkSession } from '../session/park-session.ts';
import { FAST_PASS } from '../simulation/fast-pass.ts';
import { FIREWORKS, batteriesOf, displayCost } from '../simulation/fireworks.ts';
import { formatMoney } from '../simulation/money.ts';
import { EVENT_CHOICES, EVENT_NAMES } from '../simulation/seasons.ts';
import type { EventChoice } from '../simulation/seasons.ts';
import { useGame } from '../stores/game.ts';
import { Modal } from './Modal.tsx';
import { PriceField } from './PriceField.tsx';
import { Choice, Figure } from './fields.tsx';

const CHOICES: Readonly<Record<EventChoice, { readonly name: string; readonly help: string }>> = {
  calendar: {
    name: 'In season',
    help: 'Halloween comes in October, and Christmas in December.',
  },
  off: { name: 'Never', help: 'The park looks the same all year.' },
  halloween: { name: 'Halloween', help: 'It is Halloween until you choose something else.' },
  christmas: { name: 'Christmas', help: 'It is Christmas until you choose something else.' },
};

/** What the park puts on for everybody: fast passes, seasonal events and fireworks. */
export function EventsDialog({
  session,
  onClose,
}: {
  readonly session: ParkSession;
  readonly onClose: () => void;
}) {
  return (
    <Modal title="Events and passes" onClose={onClose}>
      <FastPassFields session={session} />
      <SeasonFields session={session} />
      <FireworkFields session={session} />
      <button type="button" className="primary" onClick={onClose}>
        Done
      </button>
    </Modal>
  );
}

function FastPassFields({ session }: { readonly session: ParkSession }) {
  const price = useGame((state) => state.live?.fastPass.price ?? null);
  const sold = useGame((state) => state.live?.fastPass.sold ?? 0);
  return (
    <fieldset>
      <legend>Fast passes</legend>
      <label className="tick">
        <input
          type="checkbox"
          checked={price !== null}
          onChange={(event) =>
            void session.send({
              type: 'setFastPass',
              price: event.currentTarget.checked ? FAST_PASS.usualPrice : null,
            })
          }
        />
        Sell fast passes at the gate
      </label>
      <p className="help">
        Visitors with a pass go in front of others in every queue. Whoever they pass is a little
        less happy for it.
      </p>
      {price !== null && (
        <>
          <PriceField
            label="Fast pass price"
            price={price}
            onChange={(next) => void session.send({ type: 'setFastPass', price: next })}
          />
          <dl className="figures">
            <Figure name="Sold this month" value={sold} />
          </dl>
        </>
      )}
    </fieldset>
  );
}

function SeasonFields({ session }: { readonly session: ParkSession }) {
  const choice = useGame((state) => state.live?.eventChoice ?? 'calendar');
  const event = useGame((state) => state.live?.event);
  return (
    <fieldset>
      <legend>Seasonal events</legend>
      <Choice label="Decorate the park">
        {EVENT_CHOICES.map((each) => (
          <button
            key={each}
            type="button"
            aria-pressed={choice === each}
            onClick={() => void session.send({ type: 'setEvent', event: each })}
          >
            {CHOICES[each].name}
          </button>
        ))}
      </Choice>
      <p className="help">
        {CHOICES[choice].help} More Visitors come while an event is on.{' '}
        {event ? (
          <strong>{EVENT_NAMES[event]} is on now.</strong>
        ) : (
          <strong>No event is on now.</strong>
        )}
      </p>
    </fieldset>
  );
}

function FireworkFields({ session }: { readonly session: ParkSession }) {
  const nightly = useGame((state) => state.live?.fireworks.nightly ?? true);
  const showing = useGame((state) => state.live?.fireworks.showing ?? false);
  const objects = useGame((state) => state.layout?.objects);
  const batteries = batteriesOf({ objects: objects ?? [] }).length;
  const cost = displayCost({ objects: objects ?? [] });
  return (
    <fieldset>
      <legend>Fireworks</legend>
      <label className="tick">
        <input
          type="checkbox"
          checked={nightly}
          onChange={(event) =>
            void session.send({ type: 'setFireworks', nightly: event.currentTarget.checked })
          }
        />
        Hold a display every night
      </label>
      <p className="help">
        {batteries === 0
          ? 'You need a Firework Battery, which is with the scenery. '
          : `${batteries === 1 ? 'One Firework Battery takes' : `${batteries} Firework Batteries take`} part. Each display costs ${formatMoney(cost)}. `}
        It begins at {FIREWORKS.begins}:00, and makes everybody nearby happier.{' '}
        {showing && <strong>There is a display now.</strong>}
      </p>
    </fieldset>
  );
}
