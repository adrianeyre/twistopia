import { useEffect, useState } from 'react';
import { listCheckpoints } from '../storage/parks.ts';
import type { ParkSummary } from '../storage/parks.ts';
import { useGame } from '../stores/game.ts';
import { Modal } from './Modal.tsx';

interface FailedDialogProps {
  readonly park: string;
  /** Goes back to an earlier save of the same park. */
  readonly onReturnTo: (checkpoint: string) => void;
  /** Starts the scenario again. Left out if the park is not one. */
  readonly onRestart?: (() => void) | undefined;
  /** Goes to the title screen. */
  readonly onLeave: () => void;
}

/**
 * Shown once a park has closed for good, or a scenario has run out of time. Closing it goes to the
 * title screen, because there is no park left to go back to.
 */
export function FailedDialog({ park, onReturnTo, onRestart, onLeave }: FailedDialogProps) {
  // Out of time, as opposed to out of money.
  const isLate = useGame(({ live }) => live?.challenge != null && live.challenge.stepsLeft === 0);
  const [saves, setSaves] = useState<readonly ParkSummary[]>();
  useEffect(() => {
    let isWanted = true;
    void listCheckpoints(park)
      .catch(() => [])
      .then((found) => isWanted && setSaves(found));
    return () => {
      isWanted = false;
    };
  }, [park]);
  return (
    <Modal
      title={isLate ? 'Time has run out' : 'Your park has closed'}
      onClose={onLeave}
      footer={
        <>
          <button type="button" className={onRestart ? undefined : 'primary'} onClick={onLeave}>
            Title screen
          </button>
          {onRestart && (
            <button type="button" className="primary" onClick={onRestart}>
              Start again
            </button>
          )}
        </>
      }
    >
      <p>
        {isLate
          ? 'The goals were not all met in time.'
          : 'The balance was below zero for three months in a row, so the bank has closed the park.'}{' '}
        You can go back to an earlier month and try something different.
      </p>
      {saves?.length === 0 && <p className="help">There are no earlier saves of this park.</p>}
      {saves && saves.length > 0 && (
        <ul className="rows">
          {saves.map(({ id, date }) => (
            <li key={id}>
              <strong>{date}</strong>
              <button type="button" onClick={() => onReturnTo(id)}>
                Go back to {date}
              </button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
