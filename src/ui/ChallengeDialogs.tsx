import { useEffect, useState } from 'react';
import { STEPS_PER_DAY, STEPS_PER_MONTH } from '../simulation/calendar.ts';
import { goalText } from '../simulation/challenge.ts';
import { SCENARIOS, scenarioDefinition } from '../simulation/content/catalogue.ts';
import type { Scenario } from '../simulation/content/schema.ts';
import { formatMoney } from '../simulation/money.ts';
import { useGame } from '../stores/game.ts';
import { useProgress } from '../stores/progress.ts';
import type { Start } from '../worker/client.ts';
import { MovablePanel } from './MovablePanel.tsx';
import { Done, Modal } from './Modal.tsx';
import { Figure } from './fields.tsx';

const DIFFICULTY = { easy: 'Easy', medium: 'Medium', hard: 'Hard' } as const;
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;
const monthsText = (months: number) => `${months.toFixed(1)} months`;

/** Starts a scenario from the beginning, in a park of its own. */
export const startScenario = (
  { id, name }: Pick<Scenario, 'id' | 'name'>,
  park = crypto.randomUUID() as string,
): Start => ({
  id: park,
  park: { mode: 'challenge', scenario: id, name, seed: 1, unlimitedMoney: false },
});

/** Lists the scenarios, then shows the goals of the one that the Player picks. */
export function ChallengeDialog({
  onStart,
  onClose,
}: {
  readonly onStart: (start: Start) => void;
  readonly onClose: () => void;
}) {
  const finished = useProgress((state) => state.finished);
  const [picked, setPicked] = useState<Scenario>();
  if (picked) {
    const best = finished[picked.id];
    return (
      <Modal
        key={picked.id}
        title={picked.name}
        onClose={() => setPicked(undefined)}
        footer={
          <>
            <button type="button" onClick={() => setPicked(undefined)}>
              Back to the list
            </button>
            <button
              type="button"
              className="primary"
              onClick={() => onStart(startScenario(picked))}
            >
              Start {picked.name}
            </button>
          </>
        }
      >
        <p>{picked.introduction}</p>
        <div className="two">
          <dl className="figures">
            <Figure name="Difficulty" value={DIFFICULTY[picked.difficulty]} />
            <Figure name="Time limit" value={plural(picked.months, 'month')} />
            <Figure name="Money at the start" value={formatMoney(picked.budget)} />
            {picked.loan > 0 && <Figure name="Owed to the bank" value={formatMoney(picked.loan)} />}
            {best !== undefined && <Figure name="Your best time" value={monthsText(best)} />}
          </dl>
          <div>
            <h3>Goals</h3>
            <ul className="goals">
              {picked.goals.map((goal) => (
                <li key={goal.kind}>{goalText(goal)}</li>
              ))}
            </ul>
          </div>
        </div>
        <p className="help">
          Meet {picked.goals.length > 1 ? 'all of these at the same time' : 'this'} before the time
          runs out. Three months below zero closes the park. One month takes five minutes at normal
          speed.
        </p>
      </Modal>
    );
  }
  return (
    <Modal
      key="list"
      title="Challenges"
      onClose={onClose}
      footer={<Done onClose={onClose}>Close</Done>}
    >
      <p className="help">Each one is a park with goals, a budget and a time limit.</p>
      <ul className="rows">
        {SCENARIOS.map((scenario) => (
          <li key={scenario.id}>
            <span>
              <strong>{scenario.name}</strong>{' '}
              <span className="help">{DIFFICULTY[scenario.difficulty]}</span>
              {finished[scenario.id] !== undefined && (
                <span className="sign open">
                  <span aria-hidden="true">✓</span> Finished
                </span>
              )}
              <br />
              <span className="help">{scenario.goals.map(goalText).join('. ')}.</span>
            </span>
            <button
              type="button"
              aria-label={`Choose ${scenario.name}`}
              onClick={() => setPicked(scenario)}
            >
              Choose
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}

/** How long is left, in whole months and days. */
function timeText(steps: number): string {
  const months = Math.floor(steps / STEPS_PER_MONTH);
  const days = Math.ceil((steps % STEPS_PER_MONTH) / STEPS_PER_DAY);
  if (months === 0) return plural(days, 'day');
  return days === 0 ? plural(months, 'month') : `${plural(months, 'month')} ${plural(days, 'day')}`;
}

/** The goals and the time left. It is always on the screen while a scenario is being played. */
export function ChallengePanel({ onRestart }: { readonly onRestart: () => void }) {
  const challenge = useGame((state) => state.live?.challenge);
  const [isRestarting, setRestarting] = useState(false);
  if (!challenge || challenge.outcome !== 'playing') return null;
  const { goals, scenario, stepsLeft } = challenge;
  const isLate = stepsLeft < STEPS_PER_MONTH;
  return (
    <MovablePanel name="goals" className="card challenge" role="region">
      <p className={isLate ? 'refusal' : undefined} data-testid="time-left">
        {isLate && <span aria-hidden="true">! </span>}
        <strong>{timeText(stepsLeft)}</strong> left
      </p>
      <ul>
        {goals.map(({ text, now, done, share }) => (
          <li key={text}>
            <span className={done ? 'mood good' : 'mood waiting'} aria-hidden="true">
              {done ? '✓' : '○'}
            </span>
            <span>
              {text}
              {done && <span className="visually-hidden"> Done.</span>}
              <span className="help"> {now}</span>
            </span>
            <progress value={share} max={1} aria-label={`Progress: ${text}`} />
          </li>
        ))}
      </ul>
      <button type="button" className="small" onClick={() => setRestarting(true)}>
        Start again
      </button>
      {isRestarting && (
        <Modal
          title="Start again?"
          onClose={() => setRestarting(false)}
          footer={
            <>
              <button type="button" className="danger" onClick={onRestart}>
                Start again
              </button>
              <button type="button" className="primary" onClick={() => setRestarting(false)}>
                Keep playing
              </button>
            </>
          }
        >
          <p>
            {scenarioDefinition(scenario).name} goes back to its first day. Everything that you have
            built in it will be gone.
          </p>
        </Modal>
      )}
    </MovablePanel>
  );
}

/** Shown once, when every goal has been met. */
export function WonDialog({ onLeave }: { readonly onLeave: () => void }) {
  const challenge = useGame((state) => state.live?.challenge);
  const finish = useProgress((state) => state.finish);
  const isWon = challenge?.outcome === 'won';
  const [wasPlaying, setWasPlaying] = useState(!isWon);
  const [scenario, endedAt] = [challenge?.scenario, challenge?.endedAt];
  useEffect(() => {
    if (isWon && scenario && endedAt) finish(scenario, endedAt / STEPS_PER_MONTH);
  }, [isWon, scenario, endedAt, finish]);
  // A park that was already won when it was opened does not celebrate again.
  if (!isWon || !wasPlaying || !scenario) return null;
  const close = () => setWasPlaying(false);
  return (
    <Modal
      title="You did it!"
      onClose={close}
      footer={
        <>
          <button type="button" onClick={onLeave}>
            Title screen
          </button>
          <button type="button" className="primary" onClick={close}>
            Keep building
          </button>
        </>
      }
    >
      <p>
        You have finished <strong>{scenarioDefinition(scenario).name}</strong> in{' '}
        {monthsText((endedAt ?? 0) / STEPS_PER_MONTH)}. The time limit is over, so you can stay and
        build for as long as you like.
      </p>
    </Modal>
  );
}
