import { useCallback, useEffect, useState } from 'react';
import { MODES } from '../simulation/modes.ts';
import type { Mode } from '../simulation/modes.ts';
import { formatMoney } from '../simulation/money.ts';
import { askToKeepParks } from '../storage/parks.ts';
import type { ParkSummary } from '../storage/parks.ts';
import { MOST_PARKS, deletePark, listParks, renamePark } from '../storage/slots.ts';
import { useBackups } from '../stores/backups.ts';
import { useGuide } from '../stores/guide.ts';
import type { Start } from '../worker/client.ts';
import { ChallengeDialog } from './ChallengeDialogs.tsx';
import { CreditsDialog } from './CreditsDialog.tsx';
import { Modal } from './Modal.tsx';
import { ExportReminder, ImportButton, exportPark, importPark } from './ParkFiles.tsx';
import { SettingsDialog } from './SettingsDialog.tsx';
import { SiteFooter } from './SiteFooter.tsx';

interface TitleScreenProps {
  readonly onStart: (start: Start) => void;
  /** Why the last park could not be opened. */
  readonly problem: string | undefined;
}

type Panel =
  | { readonly kind: 'new' | 'settings' | 'challenge' | 'credits' }
  | { readonly kind: 'rename' | 'delete'; readonly park: ParkSummary };

const SAVED = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
const wordsOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

export function TitleScreen({ onStart, problem }: TitleScreenProps) {
  const [parks, setParks] = useState<readonly ParkSummary[]>();
  const [trouble, setTrouble] = useState<string>();
  const [panel, setPanel] = useState<Panel>();
  const [news, setNews] = useState('');
  const close = () => setPanel(undefined);
  useEffect(() => useBackups.getState().begin(), []);

  const refresh = useCallback(async () => {
    try {
      setParks(await listParks());
    } catch (error) {
      setParks([]);
      setTrouble(wordsOf(error));
    }
  }, []);
  useEffect(() => {
    // The list comes from the browser's database, so it can only be read after the first draw.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
  }, [refresh]);

  /** Runs one change to the saved parks, then shows the list as it now is. */
  const change = async (work: () => Promise<void>) => {
    close();
    try {
      setTrouble(undefined);
      setNews('');
      await work();
    } catch (error) {
      setNews('');
      setTrouble(wordsOf(error));
    }
    await refresh();
  };

  const exportOne = (park: ParkSummary) =>
    void change(async () => {
      await exportPark(park);
      setNews(`${park.name} is exported. Keep the file somewhere safe.`);
    });
  const latest = parks?.[0];
  const isFull = parks !== undefined && parks.length >= MOST_PARKS;
  return (
    <div className="title">
      <Skyline />
      <main className="title-main">
        <div className={parks?.length ? 'title-card card with-parks' : 'title-card card'}>
          <div className="title-start">
            <h1>Twistopia</h1>
            <p className="help">
              Build a 3D theme park in your browser, then walk in and ride everything.
            </p>
            {(problem ?? trouble) && (
              <p className="warning" role="alert">
                <span aria-hidden="true">!</span> {problem ?? trouble}
              </p>
            )}
            <p role="status" className="help">
              {news}
            </p>
            {latest && <ExportReminder park={latest} onExport={() => exportOne(latest)} />}
            <div className="stack">
              {latest && (
                <button
                  type="button"
                  className="primary large"
                  onClick={() => onStart({ id: latest.id })}
                >
                  Continue {latest.name}
                </button>
              )}
              <button
                type="button"
                className={latest ? 'large' : 'primary large'}
                disabled={!parks || isFull}
                aria-describedby={isFull ? 'full' : undefined}
                onClick={() => setPanel({ kind: 'new' })}
              >
                New park
              </button>
              <button
                type="button"
                className="large"
                disabled={!parks || isFull}
                aria-describedby={isFull ? 'full' : undefined}
                onClick={() => setPanel({ kind: 'challenge' })}
              >
                Challenges
              </button>
              <ImportButton
                isDisabled={isFull}
                onFile={(file) =>
                  void change(async () => {
                    setNews('Checking the file…');
                    setNews(`${await importPark(file)} is in your list of parks.`);
                  })
                }
              />
              <button
                type="button"
                className="large"
                onClick={() => setPanel({ kind: 'settings' })}
              >
                Settings
              </button>
              <button type="button" className="large" onClick={() => setPanel({ kind: 'credits' })}>
                Credits
              </button>
            </div>
          </div>
          {parks && parks.length > 0 && (
            <section aria-labelledby="saved-parks">
              <div className="row spread">
                <h2 id="saved-parks">Your parks</h2>
                <span className="help" data-testid="slots">
                  {parks.length} of {MOST_PARKS} saved
                </span>
              </div>
              <div className="slots" aria-hidden="true">
                {Array.from({ length: Math.max(MOST_PARKS, parks.length) }, (_, slot) => (
                  <span key={slot} className={slot < parks.length ? 'used' : undefined} />
                ))}
              </div>
              {isFull && (
                <p id="full" className="warning">
                  All {MOST_PARKS} places are full. To start or import another park, delete one.
                  Export it first if you want to keep it.
                </p>
              )}
              <ul className="parks">
                {parks.map((park) => (
                  <li key={park.id}>
                    <div>
                      <strong>{park.name}</strong>
                      <span className="help">
                        {park.mode && `${MODES[park.mode].name}. `}
                        {park.date}. Saved{' '}
                        {park.savedAt > 0 ? SAVED.format(park.savedAt) : 'at an unknown time'}
                      </span>
                    </div>
                    <div className="row">
                      <button
                        type="button"
                        aria-label={`Load ${park.name}`}
                        onClick={() => onStart({ id: park.id })}
                      >
                        Load
                      </button>
                      <button
                        type="button"
                        aria-label={`Rename ${park.name}`}
                        onClick={() => setPanel({ kind: 'rename', park })}
                      >
                        Rename
                      </button>
                      <button
                        type="button"
                        aria-label={`Export ${park.name}`}
                        onClick={() => exportOne(park)}
                      >
                        Export
                      </button>
                      <button
                        type="button"
                        className="danger"
                        aria-label={`Delete ${park.name}`}
                        onClick={() => setPanel({ kind: 'delete', park })}
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        {panel?.kind === 'new' && <NewParkDialog onStart={onStart} onClose={close} />}
        {panel?.kind === 'challenge' && (
          <ChallengeDialog
            onStart={(start) => {
              void askToKeepParks();
              onStart(start);
            }}
            onClose={close}
          />
        )}
        {panel?.kind === 'settings' && <SettingsDialog onClose={close} />}
        {panel?.kind === 'credits' && <CreditsDialog onClose={close} />}
        {panel?.kind === 'rename' && (
          <RenameDialog
            park={panel.park}
            onRename={(name) => void change(() => renamePark(panel.park, name))}
            onClose={close}
          />
        )}
        {panel?.kind === 'delete' && (
          <Modal
            title={`Delete ${panel.park.name}?`}
            onClose={close}
            footer={
              <>
                <button
                  type="button"
                  className="danger"
                  onClick={() => void change(() => deletePark(panel.park.id))}
                >
                  Delete park
                </button>
                <button type="button" className="primary" onClick={close}>
                  Keep it
                </button>
              </>
            }
          >
            <p>The park will be gone for good. You cannot undo this.</p>
          </Modal>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}

const MODE_CHOICES: readonly { readonly choice: Mode; readonly help: string }[] = [
  {
    choice: 'career',
    help: `Start with ${formatMoney(MODES.career.startingMoney)} and a few Rides, and research the rest. Three months below zero closes the park.`,
  },
  { choice: 'sandbox', help: 'Everything is unlocked, and the park never fails.' },
];

function NewParkDialog({
  onStart,
  onClose,
}: Pick<TitleScreenProps, 'onStart'> & { readonly onClose: () => void }) {
  const [name, setName] = useState('My park');
  const [mode, setMode] = useState<Mode>('career');
  const [unlimitedMoney, setUnlimitedMoney] = useState(false);
  const [isGuided, setGuided] = useState(() => !useGuide.getState().isKnown);
  return (
    <Modal
      title="New park"
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="primary">
            Start building
          </button>
        </>
      }
      onSubmit={() => {
        // Browsers may ask the Player about this, so it waits until there is a park to keep.
        void askToKeepParks();
        if (isGuided) useGuide.getState().begin();
        const [seed = 1] = crypto.getRandomValues(new Uint32Array(1));
        onStart({
          id: crypto.randomUUID(),
          park: {
            mode,
            seed,
            name: name.trim() || 'My park',
            unlimitedMoney: mode === 'sandbox' && unlimitedMoney,
          },
        });
      }}
    >
      <div className="stack">
        <label>
          Park name
          <input
            maxLength={40}
            value={name}
            onFocus={(event) => event.currentTarget.select()}
            onChange={(event) => setName(event.currentTarget.value)}
          />
        </label>
        <fieldset className="modes">
          <legend>Game mode</legend>
          {MODE_CHOICES.map(({ choice, help }) => (
            <label key={choice} className="tick">
              <input
                type="radio"
                name="mode"
                checked={mode === choice}
                onChange={() => setMode(choice)}
              />
              <span>
                <strong>{MODES[choice].name}</strong>
                <span className="help">{help}</span>
              </span>
            </label>
          ))}
        </fieldset>
        {mode === 'sandbox' && (
          <label className="tick">
            <input
              type="checkbox"
              checked={unlimitedMoney}
              onChange={(event) => setUnlimitedMoney(event.currentTarget.checked)}
            />
            Unlimited money
          </label>
        )}
        <label className="tick">
          <input
            type="checkbox"
            checked={isGuided}
            onChange={(event) => setGuided(event.currentTarget.checked)}
          />
          Show me how to play
        </label>
      </div>
    </Modal>
  );
}

interface RenameDialogProps {
  readonly park: ParkSummary;
  readonly onRename: (name: string) => void;
  readonly onClose: () => void;
}

function RenameDialog({ park, onRename, onClose }: RenameDialogProps) {
  const [name, setName] = useState(park.name);
  return (
    <Modal
      title={`Rename ${park.name}`}
      onClose={onClose}
      onSubmit={() => onRename(name)}
      footer={
        <>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="primary">
            Rename
          </button>
        </>
      }
    >
      <div className="stack">
        <label>
          Park name
          <input
            maxLength={40}
            required
            value={name}
            onChange={(event) => setName(event.currentTarget.value)}
          />
        </label>
      </div>
    </Modal>
  );
}

/** A Coaster against the evening sky. Drawn here, so the title needs no pictures. */
function Skyline() {
  const heights = Array.from({ length: 97 }, (_, index) => {
    const x = index / 96;
    return (
      250 -
      150 * Math.exp(-(((x - 0.2) / 0.09) ** 2)) -
      95 * Math.exp(-(((x - 0.47) / 0.07) ** 2)) -
      120 * Math.exp(-(((x - 0.78) / 0.1) ** 2))
    );
  });
  const line = heights
    .map((y, index) => `${index === 0 ? 'M' : 'L'}${index * 12.5} ${y.toFixed(1)}`)
    .join('');
  return (
    <svg
      className="skyline"
      viewBox="0 0 1200 320"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      <g stroke="#3a4f6b" strokeWidth="2.5" fill="none">
        {heights.map((y, index) =>
          index % 2 === 0 ? <path key={index} d={`M${index * 12.5} ${y}V320`} /> : null,
        )}
        {heights.map((y, index) => {
          const next = heights[index + 4];
          return index % 4 === 0 && next !== undefined ? (
            <path
              key={index}
              strokeWidth="1.5"
              d={`M${index * 12.5} ${y + 14}L${(index + 4) * 12.5} ${Math.max(next, y) + 44}M${index * 12.5} 300L${(index + 4) * 12.5} ${next + 40}`}
            />
          ) : null;
        })}
      </g>
      <path d={line} fill="none" stroke="#26374f" strokeWidth="9" />
      <path d={line} fill="none" stroke="#ffcf6b" strokeWidth="2.5" />
      <path d="M0 306H1200V320H0Z" fill="#26374f" />
    </svg>
  );
}
