import { useEffect, useState } from 'react';
import { keyFor, keyName } from '../input/actions.ts';
import type { Action } from '../input/actions.ts';
import type { ParkSession } from '../session/park-session.ts';
import { dateAt, formatDate } from '../simulation/calendar.ts';
import type { Speed } from '../simulation/calendar.ts';
import { formatHour } from '../simulation/daylight.ts';
import { MODES } from '../simulation/modes.ts';
import { formatMoney } from '../simulation/money.ts';
import { WEATHER_NAMES } from '../simulation/weather.ts';
import { dropNotice, useGame } from '../stores/game.ts';
import type { DialogName, Notice } from '../stores/game.ts';
import { useSettings } from '../stores/settings.ts';
import { BuildPanel } from './BuildPanel.tsx';
import { Captions } from './Captions.tsx';
import { ChallengePanel, WonDialog } from './ChallengeDialogs.tsx';
import { EventsDialog } from './EventsDialog.tsx';
import { ExploreHud } from './ExploreHud.tsx';
import { GameDialog } from './GameDialog.tsx';
import { MovablePanel } from './MovablePanel.tsx';
import { PanelsDialog } from './PanelsDialog.tsx';
import { PhotoPanel } from './PhotoPanel.tsx';
import { AvatarStart } from './AvatarStart.tsx';
import { LandDialog } from './LandDialog.tsx';
import { RidePictures } from './RidePictures.tsx';
import { TouchCamera, TouchStick } from './TouchControls.tsx';
import { FailedDialog } from './FailedDialog.tsx';
import {
  LoansDialog,
  NewsDialog,
  ResearchDialog,
  StaffDialog,
  VisitorsDialog,
} from './ManageDialogs.tsx';
import { Modal } from './Modal.tsx';
import { PriceField } from './PriceField.tsx';
import { exportPark } from './ParkFiles.tsx';
import { ReportDialog } from './ReportDialog.tsx';
import { RouteEditor } from './RouteEditor.tsx';
import { SelectionPanel } from './SelectionPanel.tsx';
import { SettingsDialog } from './SettingsDialog.tsx';
import { TrackEditor } from './TrackEditor.tsx';
import { GuidePanel } from './GuidePanel.tsx';
import { LoadingCard } from './LoadingCard.tsx';
import { Keys } from './Keys.tsx';

const NOTICE_SECONDS = 7;
const SPEED_BUTTONS: readonly { speed: Speed; action: Action; label: string; sign: string }[] = [
  { speed: 'paused', action: 'pause', label: 'Pause', sign: '❚❚' },
  { speed: 'normal', action: 'normal', label: 'Normal speed', sign: '▶' },
  { speed: 'fast', action: 'fast', label: 'Fast', sign: '▶▶' },
  { speed: 'very fast', action: 'veryFast', label: 'Very fast', sign: '▶▶▶' },
];

interface HudProps {
  readonly session: ParkSession;
  /** Goes back to the title screen. */
  readonly onLeave: () => void;
  /** Goes back to an earlier save of this park. */
  readonly onReturnTo: (checkpoint: string) => void;
  /** Starts this park's scenario again. */
  readonly onRestart: (scenario: string) => void;
  /** The park's ID in storage. */
  readonly park: string;
}

/** The dialogs for running the park, in the order of their buttons. */
const MANAGE = [
  { name: 'visitors', label: 'Visitors', Dialog: VisitorsDialog },
  { name: 'staff', label: 'Staff', Dialog: StaffDialog },
  { name: 'research', label: 'Research', Dialog: ResearchDialog },
  { name: 'land', label: 'Buy land', Dialog: LandDialog },
  { name: 'loans', label: 'Loans', Dialog: LoansDialog },
  { name: 'events', label: 'Events', Dialog: EventsDialog },
  { name: 'news', label: 'News', Dialog: NewsDialog },
] as const satisfies readonly { name: DialogName; label: string; Dialog: unknown }[];

export function Hud({ session, park, onLeave, onReturnTo, onRestart }: HudProps) {
  const view = useGame((state) => state.view);
  const dialog = useGame((state) => state.dialog);
  const isPhoto = useGame((state) => state.photo);
  const editing = useGame((state) => state.editing);
  const isRouting = useGame(({ tool }) => tool.kind === 'route');
  const status = useGame((state) => state.live?.avatar.status ?? 'walking');
  const hasFailed = useGame((state) => state.live?.failed ?? false);
  const isReady = useGame((state) => state.layout !== undefined && state.live !== undefined);
  const scenario = useGame((state) => state.live?.challenge?.scenario);
  const restart = scenario === undefined ? undefined : () => onRestart(scenario);
  if (!isReady) {
    return (
      <div className="hud">
        <p className="card opening" role="status">
          Opening the park…
        </p>
        <LoadingCard />
      </div>
    );
  }
  if (isPhoto) {
    return (
      <div className="hud" data-view="photo">
        <Notices session={session} />
        <PhotoPanel session={session} />
        <TouchStick />
      </div>
    );
  }
  const closeDialog = () => useGame.setState({ dialog: undefined });
  return (
    <div className="hud" data-view={view} data-activity={status}>
      <TopBar session={session} park={park} onLeave={onLeave} />
      <DebtWarning />
      {restart && <ChallengePanel onRestart={restart} />}
      <div className="middle">
        {view === 'build' && (
          <MovablePanel name="manage" className="card manage" role="navigation">
            {MANAGE.map(({ name, label }) => (
              <button key={name} type="button" onClick={() => useGame.setState({ dialog: name })}>
                {label}
              </button>
            ))}
          </MovablePanel>
        )}
        <GuidePanel />
        {view === 'build' &&
          (isRouting ? (
            <RouteEditor session={session} />
          ) : editing === undefined ? (
            <SelectionPanel session={session} />
          ) : (
            <TrackEditor session={session} />
          ))}
      </div>
      <LoadingCard />
      <Captions />
      <Notices session={session} />
      <RidePictures />
      {view === 'build' ? <TouchCamera session={session} /> : <TouchStick />}
      {view === 'build' ? <BuildPanel session={session} /> : <ExploreHud session={session} />}
      {dialog === 'settings' && <SettingsDialog session={session} onClose={closeDialog} />}
      {dialog === 'game' && <GameDialog session={session} onClose={closeDialog} />}
      {dialog === 'panels' && <PanelsDialog onClose={closeDialog} />}
      {dialog === 'report' && <ReportDialog onClose={closeDialog} />}
      {MANAGE.map(
        ({ name, Dialog }) =>
          dialog === name && <Dialog key={name} session={session} onClose={closeDialog} />,
      )}
      {restart && <WonDialog onLeave={onLeave} />}
      {hasFailed && (
        <FailedDialog park={park} onReturnTo={onReturnTo} onRestart={restart} onLeave={onLeave} />
      )}
    </div>
  );
}

/** Stays on screen for as long as the park is in danger. */
function DebtWarning() {
  const left = useGame((state) => state.live?.monthsLeft ?? null);
  const hasFailed = useGame((state) => state.live?.failed ?? false);
  if (left === null || hasFailed) return null;
  return (
    <p className="card warning debt-warning" role="alert">
      <span aria-hidden="true">!</span> Your balance is below zero.{' '}
      {left <= 1 ? 'The park closes within a month' : `The park closes in ${left} months`} unless
      you put it right. You cannot build or buy anything until then.
    </p>
  );
}

function TopBar({ session, park, onLeave }: Pick<HudProps, 'session' | 'park' | 'onLeave'>) {
  const name = useGame((state) => state.layout?.name ?? '');
  const view = useGame((state) => state.view);
  const visitors = useGame((state) => state.live?.visitorCount ?? 0);
  const money = useGame((state) => state.live?.money ?? 0);
  const isUnlimited = useGame((state) => state.live?.unlimitedMoney ?? false);
  const [panel, setPanel] = useState<'park' | 'leave'>();
  return (
    <header className="top-bar">
      <MovablePanel name="park" className="card bar-group">
        <h1>
          <button type="button" className="quiet" onClick={() => setPanel('park')}>
            {name}
          </button>
        </h1>
        <ParkGate session={session} />
      </MovablePanel>
      <Clock session={session} />
      {/* It cannot be hidden, because it brings back what is. */}
      <div className="card bar-group panels-card">
        <button
          type="button"
          className="panels-button"
          title="Show, hide and move the buttons"
          onClick={() => useGame.setState({ dialog: 'panels' })}
        >
          Panels
        </button>
      </div>
      <MovablePanel name="figures" className="card bar-group">
        <span className="figure" title="Visitors in the park">
          <span className="help">Visitors</span> <strong data-testid="visitors">{visitors}</strong>
        </span>
        <button
          type="button"
          className="quiet figure"
          aria-label={`Money: ${isUnlimited ? 'unlimited' : formatMoney(money)}. Open the income report.`}
          onClick={() => useGame.setState({ dialog: 'report' })}
        >
          <span className="help">Money</span>{' '}
          <strong className={money < 0 && !isUnlimited ? 'debt' : undefined}>
            {isUnlimited ? 'Unlimited' : formatMoney(money)}
          </strong>
        </button>
        <Weather />
      </MovablePanel>
      <MovablePanel name="views" className="card bar-group views">
        {view === 'build' && <AvatarStart session={session} />}
        <button type="button" className="primary" onClick={() => session.switchView()}>
          {view === 'build' ? 'Explore' : 'Build'} <Keys of="switchView" />
        </button>
        <button type="button" onClick={() => session.beginPhoto()}>
          Photo <Keys of="photo" />
        </button>
        <button type="button" onClick={() => useGame.setState({ dialog: 'settings' })}>
          Settings
        </button>
        <button type="button" onClick={() => setPanel('leave')}>
          Leave
        </button>
      </MovablePanel>
      {panel === 'park' && (
        <ParkDialog session={session} park={park} onClose={() => setPanel(undefined)} />
      )}
      {panel === 'leave' && (
        <LeaveDialog session={session} onLeave={onLeave} onClose={() => setPanel(undefined)} />
      )}
    </header>
  );
}

function ParkGate({ session }: { readonly session: ParkSession }) {
  const isOpen = useGame((state) => state.live?.open ?? false);
  return (
    <>
      <span role="status" className={isOpen ? 'sign open' : 'sign'}>
        {isOpen ? 'Open' : 'Closed'}
      </span>
      <button
        type="button"
        onClick={() => void session.send({ type: 'setParkOpen', open: !isOpen })}
      >
        {isOpen ? 'Close park' : 'Open park'}
      </button>
    </>
  );
}

function Clock({ session }: { readonly session: ParkSession }) {
  const date = useGame((state) => formatDate(dateAt(state.live?.step ?? 0)));
  const hour = useGame((state) => formatHour(state.live?.step ?? 0));
  const speed = useGame((state) => state.live?.speed ?? 'normal');
  const keys = useSettings((state) => state.keys);
  return (
    <MovablePanel name="clock" className="card bar-group clock">
      <time data-testid="date">{date}</time>
      <time title="The sun goes round once a month">{hour}</time>
      <div role="group" aria-label="Game speed" className="segments">
        {SPEED_BUTTONS.map(({ speed: choice, action, label, sign }) => (
          <button
            key={choice}
            type="button"
            aria-label={label}
            title={`${label} (${keyName(keyFor(action, keys))})`}
            aria-pressed={speed === choice}
            onClick={() => session.setSpeed(choice)}
          >
            <span aria-hidden="true">{sign}</span>
          </button>
        ))}
      </div>
      {speed === 'paused' && <span className="sign">Paused</span>}
    </MovablePanel>
  );
}

const SIGNS = { sunny: '☀', cloudy: '☁', rainy: '☂' } as const;

/** The weather now, and what comes next. */
function Weather() {
  const weather = useGame((state) => state.live?.weather);
  const [now, next, ...later] = weather ?? [];
  if (!now) return null;
  const inDays = (days: number) => (days <= 1 ? 'tomorrow' : `in ${days} days`);
  const words = (each: typeof now) => `${WEATHER_NAMES[each.kind]} ${inDays(each.inDays)}`;
  return (
    <span
      className="weather"
      data-testid="weather"
      title={['Forecast', ...(next ? [next, ...later] : []).map(words)].join('\n')}
    >
      <strong>
        <span aria-hidden="true">{SIGNS[now.kind]}</span> {WEATHER_NAMES[now.kind]}
      </strong>
      {next && <span className="help"> {words(next)}</span>}
    </span>
  );
}

function ParkDialog({
  session,
  park,
  onClose,
}: Pick<HudProps, 'session' | 'park'> & {
  readonly onClose: () => void;
}) {
  const before = useGame((state) => state.layout?.name ?? '');
  const entryPrice = useGame((state) => state.live?.entryPrice ?? 0);
  const refused = useGame((state) => state.live?.refusedEntry ?? 0);
  const isUnlimited = useGame((state) => state.live?.unlimitedMoney ?? false);
  const mode = useGame((state) => state.layout?.mode ?? 'sandbox');
  const [name, setName] = useState(before);
  const [news, setNews] = useState('');
  // Parks save themselves, but it is good to be sure.
  const saveNow = async () => setNews((await session.save()) ?? 'Your park is saved.');
  const exportNow = async () => {
    try {
      const problem = await session.save();
      if (problem) throw new Error(problem);
      await exportPark({ id: park, name: before });
      setNews('Your park is exported. Keep the file somewhere safe.');
    } catch (error) {
      setNews(error instanceof Error ? error.message : String(error));
    }
  };
  return (
    <Modal
      title="Your park"
      onClose={onClose}
      onSubmit={() => {
        if (name.trim() === before) onClose();
        else void session.send({ type: 'renamePark', name }).then((worked) => worked && onClose());
      }}
      footer={
        <>
          <button type="button" onClick={() => void saveNow()}>
            Save now
          </button>
          <button type="button" onClick={() => void exportNow()}>
            Export this park
          </button>
          <button type="submit" className="primary">
            Done
          </button>
        </>
      }
    >
      <div className="stack">
        <label>
          Park name
          <input
            maxLength={40}
            value={name}
            onChange={(event) => setName(event.currentTarget.value)}
          />
        </label>
        <PriceField
          label="Entry price"
          price={entryPrice}
          onChange={(price) => void session.send({ type: 'setEntryPrice', price })}
        />
        <p className="help">
          Visitors turned away by the entry price this month: <strong>{refused}</strong>
        </p>
        <p className="help">
          Game mode: <strong>{MODES[mode].name}</strong>
        </p>
        {mode === 'sandbox' && (
          <label className="tick">
            <input
              type="checkbox"
              checked={isUnlimited}
              onChange={(event) =>
                void session.send({
                  type: 'setUnlimitedMoney',
                  unlimited: event.currentTarget.checked,
                })
              }
            />
            Unlimited money
          </label>
        )}
        <p role="status" className="help">
          {news}
        </p>
      </div>
    </Modal>
  );
}

function LeaveDialog({
  session,
  onLeave,
  onClose,
}: Pick<HudProps, 'session' | 'onLeave'> & { readonly onClose: () => void }) {
  const [problem, setProblem] = useState<string>();
  useEffect(() => {
    let isWanted = true;
    void session.save().then((reason) => {
      if (!isWanted) return;
      if (reason) setProblem(reason);
      else onLeave();
    });
    return () => {
      isWanted = false;
    };
  }, [session, onLeave]);
  return (
    <Modal
      title={problem ? 'The park is not saved' : 'Saving your park…'}
      onClose={onClose}
      footer={
        <>
          {problem && (
            <button type="button" className="danger" onClick={onLeave}>
              Leave without saving
            </button>
          )}
          <button type="button" className="primary" onClick={onClose}>
            Keep playing
          </button>
        </>
      }
    >
      <p>{problem ?? 'You will be back at the title screen in a moment.'}</p>
    </Modal>
  );
}

/** Problems and news, plus a quiet line for screen readers. */
function Notices({ session }: { readonly session: ParkSession }) {
  const notices = useGame((state) => state.notices);
  const [spoken, setSpoken] = useState('');
  useEffect(() => session.onAnnounce(setSpoken), [session]);
  return (
    <>
      <div role="status" className="notices">
        {notices.map((notice) => (
          <NoticeCard key={notice.number} {...notice} />
        ))}
      </div>
      <div aria-live="polite" className="visually-hidden">
        {spoken}
      </div>
    </>
  );
}

function NoticeCard({ kind, text, number }: Notice) {
  useEffect(() => {
    const timer = setTimeout(() => dropNotice(number), NOTICE_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [number]);
  return (
    <p className={`card notice ${kind}`}>
      <span aria-hidden="true">{kind === 'problem' ? '!' : '✓'}</span> {text}
    </p>
  );
}
