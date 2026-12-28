import { useEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import {
  AIM_GAMES,
  FIELD,
  beginAim,
  hasWon,
  isOver,
  isStanding,
  passTime,
  placeOf,
  tryAt,
} from '../games/aiming.ts';
import type { AimGame, AimGameName, Target } from '../games/aiming.ts';
import { rawStick } from '../input/pad.ts';
import type { ParkSession } from '../session/park-session.ts';
import { useGame } from '../stores/game.ts';
import { useInput } from '../stores/input.ts';
import { useScores } from '../stores/scores.ts';
import { isMotionReduced, useSettings } from '../stores/settings.ts';
import { Keys } from './Keys.tsx';
import { Modal } from './Modal.tsx';

/** How fast the keys and a stick move the aim, in units of the field each second. */
const AIMING = 46;
/** How far one press moves it at once, so that a quick tap always counts. */
const NUDGE = 1.5;

const moved = (from: { readonly x: number; readonly y: number }, x: number, y: number) => ({
  x: Math.min(FIELD.width, Math.max(0, from.x + x)),
  y: Math.min(FIELD.height, Math.max(0, from.y + y)),
});

/** A game at a Stall: its rules, the game itself, and how it went. */
export function GameDialog({
  session,
  onClose,
}: {
  readonly session: ParkSession;
  readonly onClose: () => void;
}) {
  const playing = useGame((state) => state.playing);
  const best = useScores((state) => (playing ? state.best[playing.game] : undefined));
  const isGentle = useSettings((state) => state.gentleGames);
  const change = useSettings((state) => state.change);
  const [round, setRound] = useState(0);
  const [result, setResult] = useState<{ game: AimGame; isBest: boolean }>();
  if (!playing) return null;
  const rules = AIM_GAMES[playing.game];
  const again = () => {
    setResult(undefined);
    setRound(round + 1);
  };

  if (round > 0 && !result) {
    return (
      <Round
        key={round}
        name={playing.game}
        isGentle={isGentle}
        onClose={onClose}
        onOver={(game) =>
          setResult({ game, isBest: useScores.getState().finish(playing.game, game.score) })
        }
      />
    );
  }
  if (result) {
    const isWon = hasWon(result.game);
    return (
      <Modal
        title={rules.title}
        onClose={onClose}
        footer={
          <>
            <button type="button" onClick={onClose}>
              Leave
            </button>
            <button type="button" className={isWon ? undefined : 'primary'} onClick={again}>
              Play again
            </button>
            {isWon && (
              <button
                type="button"
                className="primary"
                onClick={() => {
                  void session.send({ type: 'takeItem', id: playing.id });
                  onClose();
                }}
              >
                Take your prize
              </button>
            )}
          </>
        }
      >
        <p role="status" data-testid="result">
          You scored <strong>{result.game.score}</strong>.{' '}
          {result.isBest ? 'That is your best so far!' : best ? `Your best is ${best}.` : ''}{' '}
          {isWon
            ? 'You win a prize.'
            : result.game.isGentle
              ? 'Any catch wins a prize, so try again.'
              : `You need ${rules.prizeAt} points for a prize.`}
        </p>
      </Modal>
    );
  }
  return (
    <Modal
      title={rules.title}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose}>
            Leave
          </button>
          <button type="button" className="primary" onClick={again}>
            Play
          </button>
        </>
      }
    >
      <ul>
        {rules.rules.map((rule) => (
          <li key={rule}>{rule}</li>
        ))}
      </ul>
      <HowTo verb={rules.verb} />
      <label className="tick">
        <input
          type="checkbox"
          checked={isGentle}
          onChange={(event) => change({ gentleGames: event.currentTarget.checked })}
        />
        Gentle games
      </label>
      <p className="help">No clock, slower targets, and any catch wins a prize.</p>
      {best !== undefined && <p>Your best score is {best}.</p>}
    </Modal>
  );
}

function HowTo({ verb }: { readonly verb: string }) {
  const device = useInput((state) => state.device);
  if (device === 'touch') return <p>Tap where you want to aim. {verb} happens at once.</p>;
  if (device === 'gamepad') return <p>Aim with the left stick. {verb} with the main button.</p>;
  return (
    <p>
      Use the mouse and click, or aim with <Keys of={['forward', 'left', 'back', 'right']} /> or the
      arrow keys and press <kbd>Space</kbd>.
    </p>
  );
}

const WAYS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
};

interface RoundProps {
  readonly name: AimGameName;
  readonly isGentle: boolean;
  readonly onClose: () => void;
  readonly onOver: (game: AimGame) => void;
}

function Round({ name, isGentle, onClose, onOver }: RoundProps) {
  const rules = AIM_GAMES[name];
  const isStill = useSettings(isMotionReduced);
  const [game, setGame] = useState(() => beginAim(name, Math.floor(Math.random() * 1e9), isGentle));
  const [aim, setAim] = useState({ x: FIELD.width / 2, y: FIELD.height / 2 });
  const button = useRef<HTMLButtonElement>(null);
  const held = useRef(new Set<string>());
  const over = useRef(onOver);
  useEffect(() => {
    over.current = onOver;
  }, [onOver]);
  const isFinished = isOver(game);

  useEffect(() => {
    if (!isFinished) return undefined;
    // Long enough to see what the last one did.
    const timer = setTimeout(() => over.current(game), 700);
    return () => clearTimeout(timer);
  }, [isFinished, game]);

  useEffect(() => {
    button.current?.focus();
    let last = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      frame = requestAnimationFrame(step);
      const seconds = Math.min(0.1, (now - last) / 1000);
      last = now;
      setGame((before) => passTime(before, seconds));
      let [x, y] = [rawStick.x, rawStick.y];
      for (const code of held.current) {
        x += WAYS[code]?.[0] ?? 0;
        y += WAYS[code]?.[1] ?? 0;
      }
      if (x === 0 && y === 0) return;
      setAim((from) => moved(from, x * AIMING * seconds, y * AIMING * seconds));
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const pointAt = (event: PointerEvent<SVGSVGElement>) => {
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    const next = {
      x: ((event.clientX - left) / width) * FIELD.width,
      y: ((event.clientY - top) / height) * FIELD.height,
    };
    setAim(next);
    return next;
  };
  const { last } = game;
  const isFresh = last !== undefined && game.seconds - last.at < 1.2;
  const said = last ? (last.points ? `${last.points} points!` : 'Missed.') : '';
  return (
    <div
      className="game-round"
      onKeyDown={(event) => {
        const way = WAYS[event.code];
        if (!way) return;
        if (!event.repeat) setAim((from) => moved(from, way[0] * NUDGE, way[1] * NUDGE));
        held.current.add(event.code);
        event.preventDefault();
      }}
      onKeyUp={(event) => held.current.delete(event.code)}
      onBlur={() => held.current.clear()}
    >
      <Modal
        title={rules.title}
        onClose={onClose}
        footer={
          <>
            <button type="button" onClick={onClose}>
              Leave
            </button>
            <button
              ref={button}
              type="button"
              className="primary large"
              disabled={isFinished}
              onClick={() => setGame((before) => tryAt(before, aim.x, aim.y))}
            >
              {rules.verb}
            </button>
          </>
        }
      >
        <dl className="game-figures">
          <div>
            <dt>Score</dt>
            <dd data-testid="score">{game.score}</dd>
          </div>
          <div>
            <dt>{rules.tries}</dt>
            <dd>{game.left}</dd>
          </div>
          {!isGentle && (
            <div>
              <dt>Seconds</dt>
              <dd>{Math.max(0, Math.ceil(rules.seconds - game.seconds))}</dd>
            </div>
          )}
        </dl>
        <svg
          className="game-field"
          viewBox={`0 0 ${FIELD.width} ${FIELD.height}`}
          role="img"
          aria-label={`${rules.title}. Aim with the arrow keys.`}
          data-testid="field"
          onPointerMove={pointAt}
          onPointerDown={(event) => {
            event.preventDefault();
            const { x, y } = pointAt(event);
            setGame((before) => tryAt(before, x, y));
          }}
        >
          {name === 'hook-a-duck' ? <Pond /> : <Shelves />}
          {game.targets.map((target) => (
            <TargetPicture key={target.id} game={game} target={target} />
          ))}
          {last && isFresh && (
            <text
              x={last.x}
              y={Math.max(6, last.y - 5 - (isStill ? 0 : (game.seconds - last.at) * 4))}
              className="game-points"
            >
              {last.points ? `+${last.points}` : 'Miss'}
            </text>
          )}
          <Aim name={name} {...aim} />
        </svg>
        <p role="status" className="visually-hidden">
          {isFresh ? said : ''}
        </p>
      </Modal>
    </div>
  );
}

function Pond() {
  return (
    <>
      <rect width="100" height="60" fill="#2f7d5b" />
      <ellipse cx="50" cy="32" rx="46" ry="26" fill="#b5462f" />
      <ellipse cx="50" cy="31" rx="43" ry="23.5" fill="#4fa9cf" />
      <ellipse cx="50" cy="31" rx="24" ry="9.5" fill="#f3e3b4" stroke="#b5462f" strokeWidth="1.5" />
    </>
  );
}

function Shelves() {
  return (
    <>
      <rect width="100" height="60" fill="#23405c" />
      {[20.5, 35.5, 50.5].map((y) => (
        <rect key={y} y={y} width="100" height="3" fill="#8a5a33" />
      ))}
      <rect y="0" width="100" height="5" fill="#c8402f" />
    </>
  );
}

function TargetPicture({ game, target }: { readonly game: AimGame; readonly target: Target }) {
  if (!isStanding(game, target)) return null;
  const { x, y } = placeOf(game, target.id);
  if (game.name === 'hook-a-duck') {
    return (
      <g transform={`translate(${x} ${y})`}>
        <ellipse
          cx="0"
          cy="2.6"
          rx="4.6"
          ry="2.6"
          fill="#f2c230"
          stroke="#7a5a00"
          strokeWidth=".4"
        />
        <circle cx="2.4" cy="-.4" r="2.2" fill="#f2c230" stroke="#7a5a00" strokeWidth=".4" />
        <path d="M4.4 -.6 L6.6 .1 L4.4 .8 Z" fill="#d9601a" />
        <circle cx="3" cy="-1" r=".45" fill="#14263a" />
        <circle cx="0" cy="-1.8" r="1.7" fill="none" stroke="#14263a" strokeWidth=".7" />
      </g>
    );
  }
  const colour = target.points === 5 ? '#f2c230' : target.points === 2 ? '#e8e4da' : '#e2824a';
  return (
    <g transform={`translate(${x} ${y})`}>
      {target.points === 5 ? (
        <path
          d="M0 -4.6 L1.3 -1.6 L4.6 -1.4 L2 .7 L2.9 4 L0 2.2 L-2.9 4 L-2 .7 L-4.6 -1.4 L-1.3 -1.6 Z"
          fill={colour}
          stroke="#14263a"
          strokeWidth=".4"
        />
      ) : (
        <circle r="4" fill={colour} stroke="#14263a" strokeWidth=".4" />
      )}
      <text className="game-number" y="1.5">
        {target.points}
      </text>
    </g>
  );
}

function Aim({
  name,
  x,
  y,
}: {
  readonly name: AimGameName;
  readonly x: number;
  readonly y: number;
}) {
  if (name === 'hook-a-duck') {
    return (
      <g
        data-testid="aim"
        data-y={Math.round(y)}
        transform={`translate(${x} ${y})`}
        fill="none"
        stroke="#fff"
        strokeLinecap="round"
      >
        <path d="M0 -60 V-3 M0 -3 V.6 A1.6 1.6 0 0 0 3.2 .6" stroke="#14263a" strokeWidth="1.8" />
        <path d="M0 -60 V-3 M0 -3 V.6 A1.6 1.6 0 0 0 3.2 .6" strokeWidth=".8" />
      </g>
    );
  }
  return (
    <g data-testid="aim" data-y={Math.round(y)} transform={`translate(${x} ${y})`} fill="none">
      {['#14263a', '#fff'].map((colour, index) => (
        <path
          key={colour}
          d="M-5 0 H-1.5 M5 0 H1.5 M0 -5 V-1.5 M0 5 V1.5 M3 0 A3 3 0 1 1 -3 0 A3 3 0 1 1 3 0"
          stroke={colour}
          strokeWidth={index === 0 ? 1.5 : 0.6}
        />
      ))}
    </g>
  );
}
