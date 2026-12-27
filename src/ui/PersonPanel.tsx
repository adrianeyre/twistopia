import type { ReactNode } from 'react';
import type { ParkSession } from '../session/park-session.ts';
import { formatMoney } from '../simulation/money.ts';
import { actOf } from '../simulation/staff/acts.ts';
import { STAFF_SETTINGS, staffName } from '../simulation/staff/staff.ts';
import { NEEDS } from '../simulation/visitors/needs.ts';
import type { NeedName } from '../simulation/visitors/needs.ts';
import { useGame } from '../stores/game.ts';
import { Picture } from './Picture.tsx';
import { Figure, Meter } from './fields.tsx';

interface PersonProps {
  readonly session: ParkSession;
  readonly id: number;
}

function PersonCard({
  session,
  title,
  children,
}: {
  readonly session: ParkSession;
  readonly title: string;
  readonly children: ReactNode;
}) {
  return (
    <section className="card side" aria-label={title}>
      <div className="row spread">
        <h2>{title}</h2>
        <button type="button" className="quiet" onClick={() => session.select(undefined)}>
          Close
        </button>
      </div>
      {children}
    </section>
  );
}

const NEED_WORDS: readonly (readonly [NeedName, string])[] = [
  ['hunger', 'Hunger'],
  ['thirst', 'Thirst'],
  ['tiredness', 'Tiredness'],
  ['nausea', 'Nausea'],
  ['toilet', 'Needs the toilet'],
];

/** The needs, money and recent thoughts of one Visitor. */
export function VisitorPanel({ session, id }: PersonProps) {
  const visitor = useGame(({ live }) => (live?.watched?.id === id ? live.watched : undefined));
  if (!visitor) return null;
  const { happiness, needs, money, likes, carrying, fastPass } = visitor;
  // They can think the same thing twice, but reading it twice tells the Player nothing.
  const thoughts = visitor.thoughts.filter(
    ({ text }, index, all) => all.findIndex((other) => other.text === text) === index,
  );
  return (
    <PersonCard session={session} title={`Visitor ${id}`}>
      <dl className="figures">
        <Figure name="Money left" value={formatMoney(money)} />
        <Figure name="Likes an intensity of about" value={likes.toFixed(1)} />
        <Figure name="Fast pass" value={fastPass ? 'Yes' : 'No'} />
        <Figure name="Carrying" value={carrying.length > 0 ? carrying.join(', ') : 'Nothing'} />
      </dl>
      <div className="meters">
        <Meter label="Happiness" value={happiness} isBad={happiness < 100 - NEEDS.badAt} />
        {NEED_WORDS.map(([need, label]) => (
          <Meter key={need} label={label} value={needs[need]} isBad={needs[need] >= NEEDS.badAt} />
        ))}
      </div>
      <h3>Thoughts</h3>
      {thoughts.length === 0 ? (
        <p className="help">Nothing much yet.</p>
      ) : (
        <ul className="thoughts">
          {thoughts.map(({ text, good }) => (
            <li key={text}>
              <Mood good={good} /> {text}
            </li>
          ))}
        </ul>
      )}
    </PersonCard>
  );
}

/** Says whether a thought is a happy one, by shape as well as colour. */
export function Mood({ good }: { readonly good: boolean }) {
  return (
    <span className={good ? 'mood good' : 'mood'} role="img" aria-label={good ? 'Good' : 'Bad'}>
      {good ? '✓' : '!'}
    </span>
  );
}

/** What one member of staff is doing, and where they work. */
export function StaffPanel({ session, id }: PersonProps) {
  const member = useGame(({ live }) => live?.staff.find((each) => each.id === id));
  if (!member) return null;
  const { role, act, doing, area } = member;
  const { wage, does: job } = STAFF_SETTINGS[role];
  const name = staffName(member);
  const does = act ? actOf(act).does : job;
  const across = area && `${area.to.x - area.from.x + 1} by ${area.to.z - area.from.z + 1} tiles`;
  return (
    <PersonCard session={session} title={`${name} ${id}`}>
      <Picture of={{ kind: 'staff', role, act }} />
      <p className="help">{does}</p>
      <dl className="figures">
        <Figure name="Now" value={doing} />
        <Figure name="Wage" value={`${formatMoney(wage)} a month`} />
        <Figure name="Works in" value={across ?? 'The whole park'} />
      </dl>
      <div className="row">
        <button
          type="button"
          onClick={() => useGame.setState({ tool: { kind: 'area', staff: id } })}
        >
          Choose an area
        </button>
        {area && (
          <button
            type="button"
            onClick={() => void session.send({ type: 'setArea', id, area: null })}
          >
            Whole park
          </button>
        )}
      </div>
      <button
        type="button"
        className="danger"
        onClick={() => void session.send({ type: 'dismiss', id })}
      >
        Dismiss
      </button>
    </PersonCard>
  );
}
