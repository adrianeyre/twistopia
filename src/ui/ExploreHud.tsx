import type { ParkSession } from '../session/park-session.ts';
import { nameOf } from '../simulation/building/objects.ts';
import { productOf } from '../simulation/carrying.ts';
import type { Place, Product } from '../simulation/content/schema.ts';
import { motionFor } from '../simulation/rides/placed.ts';
import { useGame } from '../stores/game.ts';
import { useInput } from '../stores/input.ts';
import { DODGEMS_RULES } from '../games/dodgems.ts';
import { useScores } from '../stores/scores.ts';
import { MovablePanel } from './MovablePanel.tsx';
import { Keys } from './Keys.tsx';

export function ExploreHud({ session }: { readonly session: ParkSession }) {
  const avatar = useGame((state) => state.live?.avatar);
  const isRiding = avatar?.status === 'riding';
  return (
    <>
      <Readout />
      <Bumps />
      <Carried session={session} />
      <MovablePanel name="explore" className="bottom-bar">
        {/* Screen readers say this whenever it changes. */}
        <div role="status">
          <Prompt session={session} />
        </div>
        {isRiding && (
          <>
            <button type="button" onClick={() => session.changeCamera()}>
              Change camera <Keys of="camera" />
            </button>
            <button type="button" onClick={() => session.skipRide()}>
              Skip ride <Keys of="skip" />
            </button>
          </>
        )}
      </MovablePanel>
    </>
  );
}

function Prompt({ session }: { readonly session: ParkSession }) {
  const nearby = useGame((state) => state.nearby);
  const seat = useGame((state) => state.seat);
  const status = useGame((state) => state.live?.avatar.status);
  const ahead = useGame((state) => state.live?.avatarQueue?.ahead);
  const speed = useGame((state) => state.live?.speed);
  const name = useGame(({ live, layout }) => {
    const id = live?.avatar.status === 'walking' ? undefined : live?.avatar.attraction;
    const object = layout?.objects.find((other) => other.id === id);
    return object && nameOf(object);
  });
  const device = useInput((state) => state.device);
  const isPad = device === 'gamepad';
  const isTouch = device === 'touch';
  /** What the movement keys do on this Ride. */
  const controls = useGame(({ live, layout }) => {
    const id = live?.avatar.status === 'riding' ? live.avatar.attraction : undefined;
    const object = layout?.objects.find((other) => other.id === id);
    if (object?.kind !== 'ride') return undefined;
    const { inside, lever, drive } = motionFor(object);
    return inside ? 'walk' : lever ? 'lever' : drive ? 'drive' : undefined;
  });
  if (speed === 'paused' && status !== 'walking') {
    return (
      <p className="card">
        The park is paused. <Keys of="pause" /> Carry on
      </p>
    );
  }
  if (status === 'riding') {
    return (
      <p className="card">
        {controls === 'walk'
          ? `You are inside ${name}. Walk around until you find the way out.`
          : `You are riding ${name}. ${isTouch ? 'Drag' : isPad ? 'Move the right stick' : 'Move the mouse'} to look around.`}
        {controls === 'lever' && (
          <>
            {' '}
            {isTouch ? (
              'Push the stick up or down to go higher or lower.'
            ) : isPad ? (
              'Left stick up or down to go higher or lower.'
            ) : (
              <>
                <Keys of="forward" /> Go higher <Keys of="back" /> Go lower
              </>
            )}
          </>
        )}
        {controls === 'drive' && (
          <>
            {' '}
            {isTouch ? (
              'Use the stick to go, slow down and steer.'
            ) : isPad ? (
              'Left stick to go, slow down and steer.'
            ) : (
              <>
                <Keys of="forward" /> Go <Keys of="back" /> Slow down{' '}
                <Keys of={['left', 'right']} /> Steer
              </>
            )}
          </>
        )}
      </p>
    );
  }
  if (status === 'queueing') {
    return (
      <div className="card bar-group">
        <p>
          Queueing for {name}.{' '}
          {ahead === 0 ? 'You are next.' : ahead === undefined ? '' : `${ahead} ahead of you.`}
        </p>
        <button type="button" onClick={() => session.use()}>
          Leave the queue <Keys of="use" />
        </button>
      </div>
    );
  }
  if (nearby?.broken) return <p className="card">{nearby.name} has broken down.</p>;
  if (nearby && !nearby.open) return <p className="card">{nearby.name} is closed.</p>;
  if (nearby?.game) {
    return (
      <button type="button" className="primary" onClick={() => session.use()}>
        Play {nearby.name} <Keys of="use" />
      </button>
    );
  }
  if (nearby?.kind === 'stall' && nearby.product) {
    return (
      <button type="button" onClick={() => session.use()}>
        Take {nearby.product.kind === 'game' ? 'a prize' : nearby.product.name.toLowerCase()} from{' '}
        {nearby.name} <Keys of="use" />
      </button>
    );
  }
  if (nearby) {
    return (
      <div className="card bar-group">
        <button type="button" className="primary" onClick={() => session.use()}>
          Queue for {nearby.name} <Keys of="use" />
        </button>
        {nearby.hasEnds && (
          <button type="button" onClick={() => session.changeSeat()}>
            Seat: {seat} <Keys of="seat" />
          </button>
        )}
      </div>
    );
  }
  if (isTouch) {
    return <p className="card">Use the stick to walk. Drag the park to look around.</p>;
  }
  if (isPad) {
    return <p className="card">Left stick to walk. Right stick to look around.</p>;
  }
  return (
    <p className="card">
      <Keys of={['forward', 'left', 'back', 'right']} /> or arrow keys to walk. Click to look
      around, <kbd>Esc</kbd> to release the mouse.
    </p>
  );
}

/** What the Avatar carries, with a way to use it and to be rid of it. */
function Carried({ session }: { readonly session: ParkSession }) {
  const items = useGame((state) => state.live?.avatarItems);
  const isRiding = useGame((state) => state.live?.avatar.status === 'riding');
  const carried = (Object.keys(items ?? {}) as Place[]).flatMap((place) => {
    const item = items?.[place];
    return item ? [{ place, bites: item.bites, product: productOf(item.product) }] : [];
  });
  if (carried.length === 0) return null;
  if (isRiding) {
    const names = carried.map(({ product }) => product.name.toLowerCase());
    return (
      <p className="card carried">
        Put away until the Ride is over: <strong>{names.join(', ')}</strong>
      </p>
    );
  }
  return (
    <section className="card carried" aria-label="What you are carrying">
      <h2>Carrying</h2>
      <ul>
        {carried.map(({ place, bites, product }, index) => (
          <li key={place} className="row">
            <strong>{product.name}</strong>
            <span className="help">
              {bites === null ? WHERE[place] : `${bites} ${wordFor(product, bites)} left`}
            </span>
            {bites !== null && (
              <button type="button" className="small" onClick={() => session.takeBite()}>
                {product.kind === 'drink' ? 'Drink' : 'Eat'} <Keys of="bite" />
              </button>
            )}
            <button
              type="button"
              className="small"
              aria-label={`Throw away the ${product.name.toLowerCase()}`}
              onClick={() => session.discard(place)}
            >
              Throw away {index === carried.length - 1 && <Keys of="discard" />}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

const WHERE: Readonly<Record<Place, string>> = {
  hand: 'In your hand',
  arm: 'Under your arm',
  head: 'On your head',
  balloon: 'On a string',
};
const wordFor = ({ kind }: Product, count: number) =>
  `${kind === 'drink' ? 'sip' : 'bite'}${count === 1 ? '' : 's'}`;

/** The score on the Dodgems. */
function Bumps() {
  const bumps = useGame((state) => state.bumps);
  const best = useScores((state) => state.best.dodgems);
  if (!bumps) return null;
  return (
    <section className="card readout bumps" aria-label="Dodgems">
      <dl className="figures">
        <div>
          <dt>Score</dt>
          <dd data-testid="bumps">{bumps.score}</dd>
        </div>
        <div>
          <dt>Bumps</dt>
          <dd>{bumps.hits}</dd>
        </div>
        {best !== undefined && (
          <div>
            <dt>Best</dt>
            <dd>{best}</dd>
          </div>
        )}
      </dl>
      <p className="help">{DODGEMS_RULES}</p>
    </section>
  );
}

function Readout() {
  const readout = useGame((state) => state.readout);
  if (!readout) return null;
  return (
    <dl className="card figures readout">
      <div>
        <dt>Speed</dt>
        <dd>{readout.kilometresPerHour} km/h</dd>
      </div>
      <div>
        <dt>Height</dt>
        <dd>{readout.heightMetres} m</dd>
      </div>
      <div>
        <dt>G-force</dt>
        <dd>{readout.gForce.toFixed(1)} G</dd>
      </div>
    </dl>
  );
}
