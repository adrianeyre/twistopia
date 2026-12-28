import { useState } from 'react';
import type { ParkSession } from '../session/park-session.ts';
import { dateAt, formatDate } from '../simulation/calendar.ts';
import { monthlyInterest } from '../simulation/loans.ts';
import { rulesOf } from '../simulation/modes.ts';
import { formatMoney } from '../simulation/money.ts';
import {
  BUDGET_STEP,
  HIGHEST_BUDGET,
  RESEARCH_TREE,
  isUnlocked,
  isWithinReach,
  lockReason,
  monthsToFinish,
  researchItem,
} from '../simulation/research.ts';
import type { ResearchItem } from '../simulation/research.ts';
import { ACTS } from '../simulation/staff/acts.ts';
import type { ActId } from '../simulation/staff/acts.ts';
import { STAFF_SETTINGS, staffName } from '../simulation/staff/staff.ts';
import type { Role } from '../simulation/staff/staff.ts';
import { useGame } from '../stores/game.ts';
import { Done, Modal } from './Modal.tsx';
import { Mood } from './PersonPanel.tsx';
import { Picture } from './Picture.tsx';
import { Figure, Meter, Slider } from './fields.tsx';

interface DialogProps {
  readonly session: ParkSession;
  readonly onClose: () => void;
}

/** What the whole crowd feels and thinks most. */
export function VisitorsDialog({ onClose }: DialogProps) {
  const thoughts = useGame((state) => state.thoughts);
  const count = useGame((state) => state.live?.visitorCount ?? 0);
  const happiness = useGame((state) => state.live?.happiness ?? 0);
  return (
    <Modal title="Visitors" onClose={onClose} footer={<Done onClose={onClose} />}>
      <div className="two">
        <div>
          <dl className="figures">
            <Figure name="In the park" value={count} />
          </dl>
          {count > 0 && (
            <div className="meters">
              <Meter label="Average happiness" value={happiness} isBad={happiness < 40} />
            </div>
          )}
          <p className="help">Click on a Visitor in the park to see what they need.</p>
        </div>
        <div>
          <h3>What they think most</h3>
          {thoughts.length === 0 ? (
            <p className="help">Nobody has anything to say yet.</p>
          ) : (
            <ul className="thoughts">
              {thoughts.map(({ text, good, count: people }) => (
                <li key={text}>
                  <Mood good={good} /> {text} <strong className="count">{people}</strong>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Modal>
  );
}

/** Everybody who can be hired. Each entertainer plays a different part. */
const JOBS: readonly {
  readonly role: Role;
  readonly act: ActId | null;
  readonly does: string;
}[] = [
  ...(['mechanic', 'cleaner'] as const).map((role) => ({
    role,
    act: null,
    does: STAFF_SETTINGS[role].does,
  })),
  ...ACTS.map(({ id, does }) => ({ role: 'entertainer' as const, act: id, does })),
];

export function StaffDialog({ session, onClose }: DialogProps) {
  const staff = useGame((state) => state.live?.staff ?? []);
  const wages = staff.reduce((sum, { role }) => sum + STAFF_SETTINGS[role].wage, 0);
  return (
    <Modal title="Staff" onClose={onClose} footer={<Done onClose={onClose} />}>
      <p className="help">
        Wages are paid at the end of each month. They come to{' '}
        <strong>{formatMoney(wages)} a month</strong> now.
      </p>
      <section className="role" aria-labelledby="working-here">
        <h3 id="working-here">Working here: {staff.length}</h3>
        {staff.length === 0 && <p className="help">Nobody yet.</p>}
        {staff.length > 0 && (
          <ul className="rows">
            {staff.map((member) => {
              const { id, doing } = member;
              const name = `${staffName(member)} ${id}`;
              return (
                <li key={id}>
                  <span>
                    <strong>{name}</strong> <span className="help">{doing}</span>
                  </span>
                  <span className="row">
                    <button
                      type="button"
                      className="small"
                      aria-label={`Show ${name}`}
                      onClick={() => {
                        onClose();
                        session.showPerson('staff', id);
                      }}
                    >
                      Show
                    </button>
                    <button
                      type="button"
                      className="small danger"
                      aria-label={`Dismiss ${name}`}
                      onClick={() => void session.send({ type: 'dismiss', id })}
                    >
                      Dismiss
                    </button>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <section className="role" aria-labelledby="hire">
        <h3 id="hire">Hire somebody</h3>
        <p className="help">
          Entertainers cheer people up, above all in queues. All of them are just as good at it.
        </p>
        <ul className="choices">
          {JOBS.map(({ role, act, does }) => {
            const name = staffName({ role, act });
            const here = staff.filter((member) => staffName(member) === name).length;
            return (
              <li key={name}>
                <button
                  type="button"
                  className="choice"
                  onClick={() =>
                    void session.send({ type: 'hire', role, ...(act !== null && { act }) })
                  }
                >
                  <Picture of={{ kind: 'staff', role, act }} />
                  <strong>Hire {act ? name : `a ${name.toLowerCase()}`}</strong>
                  <span className="cost">{formatMoney(STAFF_SETTINGS[role].wage)} a month</span>
                  <span className="help">
                    {does}
                    {here > 0 && ` ${here} here.`}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </Modal>
  );
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

export function ResearchDialog({ session, onClose }: DialogProps) {
  const mode = useGame((state) => state.layout?.mode ?? 'sandbox');
  const research = useGame((state) => state.live?.research);
  if (!research) return null;
  if (!rulesOf({ mode }).hasResearch) {
    return (
      <Modal title="Research" onClose={onClose} footer={<Done onClose={onClose} />}>
        <p>
          {rulesOf({ mode }).isLimited
            ? 'A scenario decides what you can build. Start a Career park to research new Rides.'
            : 'Everything is unlocked in a Sandbox park. Start a Career park to research new Rides.'}
        </p>
      </Modal>
    );
  }
  const unlocks = { mode, research };
  const { budget, current } = research;
  const item = current === null ? undefined : researchItem(current);
  const costOf = ({ research: needs }: ResearchItem) => (needs === 'start' ? 0 : needs.cost);
  const share = (each: ResearchItem) => ((research.spent[each.id] ?? 0) / costOf(each)) * 100;
  const waitOf = (each: ResearchItem) => {
    const months = Math.ceil(monthsToFinish(research, each));
    return Number.isFinite(months) ? `about ${plural(months, 'month')} at this budget` : undefined;
  };
  const locked = RESEARCH_TREE.filter(({ id }) => !isUnlocked(unlocks, id));
  const row = (each: ResearchItem) => {
    const { id, name, kind } = each;
    const isNow = id === current;
    return (
      <li key={id}>
        <span>
          <strong>{name}</strong> <span className="help">{kind}</span>
          <br />
          <span className="help">
            {isWithinReach(unlocks, id)
              ? [formatMoney(costOf(each)), waitOf(each)].filter(Boolean).join(', ')
              : lockReason(unlocks, id)}
          </span>
        </span>
        {isWithinReach(unlocks, id) && (
          <button
            type="button"
            className="small"
            aria-pressed={isNow}
            aria-label={isNow ? `Researching ${name}` : `Research ${name}`}
            onClick={() => void session.send({ type: 'chooseResearch', id })}
          >
            {isNow ? 'Researching' : 'Research'}
          </button>
        )}
      </li>
    );
  };
  return (
    <Modal title="Research" onClose={onClose} footer={<Done onClose={onClose} />}>
      <Slider
        label="Monthly budget"
        text={budget === 0 ? 'Nothing' : `${formatMoney(budget)} a month`}
        value={budget}
        min={0}
        max={HIGHEST_BUDGET}
        step={BUDGET_STEP}
        onChange={(pennies) => void session.send({ type: 'setResearchBudget', pennies })}
      />
      {item ? (
        <div className="meters">
          <Meter label={`${item.name}, share done`} value={share(item)} />
        </div>
      ) : (
        <p className="warning">
          {locked.length > 0
            ? 'Nothing is being researched. Choose something below.'
            : 'Everything is unlocked.'}
        </p>
      )}
      {item && budget === 0 && (
        <p className="warning">Research needs a budget before it can start.</p>
      )}
      <div className="two">
        <div>
          <h3>Ready to research</h3>
          <ul className="rows">{locked.filter(({ id }) => isWithinReach(unlocks, id)).map(row)}</ul>
        </div>
        <div>
          <h3>Later</h3>
          <ul className="rows">
            {locked.filter(({ id }) => !isWithinReach(unlocks, id)).map(row)}
          </ul>
        </div>
      </div>
    </Modal>
  );
}

export function LoansDialog({ session, onClose }: DialogProps) {
  const mode = useGame((state) => state.layout?.mode ?? 'sandbox');
  const owed = useGame((state) => state.live?.loan ?? 0);
  const { limit, monthlyRate, step } = rulesOf({ mode }).loan;
  const [amount, setAmount] = useState(step);
  const canBorrow = limit - owed;
  const cost = (pennies: number) => formatMoney(monthlyInterest(pennies, monthlyRate));
  // The last of a loan can always be repaid in one go.
  const repayment = Math.min(amount, owed);
  return (
    <Modal
      title="Loans"
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose}>
            Done
          </button>
          <button
            type="button"
            disabled={owed === 0}
            onClick={() => void session.send({ type: 'repay', pennies: repayment })}
          >
            Repay {formatMoney(owed === 0 ? amount : repayment)}
          </button>
          <button
            type="button"
            className="primary"
            disabled={amount > canBorrow}
            onClick={() => void session.send({ type: 'borrow', pennies: amount })}
          >
            Borrow {formatMoney(amount)}
          </button>
        </>
      }
    >
      <div className="two">
        <dl className="figures">
          <Figure name="You owe" value={formatMoney(owed)} />
          <Figure name="The most you can owe" value={formatMoney(limit)} />
          <Figure name="Interest" value={`${monthlyRate * 100}% a month`} />
          <Figure name="Interest each month now" value={cost(owed)} />
        </dl>
        <div>
          <Slider
            label="Amount"
            text={formatMoney(amount)}
            value={amount}
            min={step}
            max={limit}
            step={step}
            onChange={setAmount}
          />
          <p data-testid="loan-cost">
            {amount > canBorrow
              ? `You can borrow ${formatMoney(canBorrow)} more at most.`
              : `If you borrow ${formatMoney(amount)}, you will owe ${formatMoney(owed + amount)} and pay ${cost(owed + amount)} interest each month.`}
          </p>
          <p className="help">You can repay early at any time. It costs nothing extra.</p>
        </div>
      </div>
    </Modal>
  );
}

export function NewsDialog({ session, onClose }: DialogProps) {
  const news = useGame((state) => state.live?.news ?? []);
  const objects = useGame((state) => state.layout?.objects ?? []);
  return (
    <Modal title="News" onClose={onClose} footer={<Done onClose={onClose} />}>
      {news.length === 0 ? (
        <p>Nothing has happened yet.</p>
      ) : (
        <ul className="rows">
          {news.toReversed().map(({ number, step, kind, text, about }) => (
            <li key={number}>
              <span>
                {kind !== 'info' && <Mood good={kind === 'good'} />} {text}
                <br />
                <span className="help">{formatDate(dateAt(step))}</span>
              </span>
              {about !== null && objects.some(({ id }) => id === about) && (
                <button
                  type="button"
                  className="small"
                  aria-label={`Show where: ${text}`}
                  onClick={() => {
                    onClose();
                    session.select({ kind: 'object', id: about });
                    session.build.show(about);
                  }}
                >
                  Show
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
