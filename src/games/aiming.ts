/**
 * The rules of the two games where the Player aims at things that move: Hook-a-Duck and the
 * Shooting Gallery. Nothing here draws, and the same seed always gives the same game.
 */

/** The playing field, in its own units. */
export const FIELD = { width: 100, height: 60 } as const;

export type AimGameName = 'hook-a-duck' | 'shooting-gallery';

interface AimRules {
  readonly title: string;
  readonly rules: readonly string[];
  /** What the button does. */
  readonly verb: string;
  /** What the Player has a number of. */
  readonly tries: string;
  readonly count: number;
  readonly seconds: number;
  /** How close the aim must be to a target. */
  readonly reach: number;
  /** Points needed for a prize. */
  readonly prizeAt: number;
  /** True for targets that stand up again. */
  readonly returns: boolean;
}

export const AIM_GAMES: Readonly<Record<AimGameName, AimRules>> = {
  'hook-a-duck': {
    title: 'Hook-a-Duck',
    rules: [
      'Move the hook over the ring on a duck, then dip it.',
      'Each duck has 1, 2 or 5 points written underneath, so you only find out once you have it.',
      'You have 10 dips and 60 seconds. 8 points win a prize.',
    ],
    verb: 'Dip the hook',
    tries: 'Dips',
    count: 10,
    seconds: 60,
    reach: 4.2,
    prizeAt: 8,
    returns: false,
  },
  'shooting-gallery': {
    title: 'Shooting Gallery',
    rules: [
      'Aim the cork gun at the tin targets and fire.',
      'The bottom row scores 1 point, the middle row 2, and the quick top row 5.',
      'You have 20 corks and 45 seconds. 20 points win a prize.',
    ],
    verb: 'Fire',
    tries: 'Corks',
    count: 20,
    seconds: 45,
    reach: 3.6,
    prizeAt: 20,
    returns: true,
  },
};

export interface Target {
  readonly id: number;
  readonly points: number;
  /** When it was last hit, in seconds of the game. */
  readonly hitAt: number | undefined;
}

export interface Try {
  readonly x: number;
  readonly y: number;
  /** 0 for a miss. */
  readonly points: number;
  readonly at: number;
}

export interface AimGame {
  readonly name: AimGameName;
  /** True for a game without a clock, with slower targets, where every catch wins. */
  readonly isGentle: boolean;
  readonly seconds: number;
  readonly left: number;
  readonly score: number;
  readonly targets: readonly Target[];
  readonly last: Try | undefined;
}

const DUCKS = 9;
const ROW = 5;
const ROWS = [
  { points: 5, y: 15, speed: 17 },
  { points: 2, y: 30, speed: -11 },
  { points: 1, y: 45, speed: 8 },
] as const;
/** Seconds that a tin target lies down for. */
const STANDS_UP_AFTER = 5;
const GENTLE_SPEED = 0.5;

/** A small repeatable shuffle, so that nobody can learn which ducks are worth most. */
function shuffled(values: readonly number[], seed: number): number[] {
  const result = [...values];
  let state = seed >>> 0 || 1;
  for (let index = result.length - 1; index > 0; index--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const other = Math.floor((state / 2 ** 32) * (index + 1));
    [result[index], result[other]] = [result[other] as number, result[index] as number];
  }
  return result;
}

export function beginAim(name: AimGameName, seed: number, isGentle: boolean): AimGame {
  const points =
    name === 'hook-a-duck'
      ? shuffled([1, 1, 1, 1, 2, 2, 2, 5, 5], seed)
      : ROWS.flatMap((row) => Array.from({ length: ROW }, () => row.points));
  return {
    name,
    isGentle,
    seconds: 0,
    left: AIM_GAMES[name].count,
    score: 0,
    targets: points.map((each, id) => ({ id, points: each, hitAt: undefined })),
    last: undefined,
  };
}

/** Where a target is. It follows from the time alone. */
export function placeOf(game: AimGame, id: number): { readonly x: number; readonly y: number } {
  const seconds = game.seconds * (game.isGentle ? GENTLE_SPEED : 1);
  if (game.name === 'hook-a-duck') {
    const turn = (id / DUCKS) * Math.PI * 2 + seconds * 0.32;
    const drift = Math.sin(seconds * 0.7 + id * 2.1) * 2;
    return { x: 50 + Math.cos(turn) * (35 + drift), y: 31 + Math.sin(turn) * (17 + drift / 2) };
  }
  const row = ROWS[Math.floor(id / ROW)] ?? ROWS[0];
  // They go out of sight at one end before they come back at the other.
  const across = FIELD.width + 20;
  const along = (id % ROW) * (across / ROW) + row.speed * seconds;
  return { x: (((along % across) + across) % across) - 10, y: row.y };
}

export const isStanding = (game: AimGame, { hitAt }: Target): boolean =>
  hitAt === undefined || (AIM_GAMES[game.name].returns && game.seconds - hitAt > STANDS_UP_AFTER);

export const isOver = (game: AimGame): boolean =>
  game.left === 0 ||
  (!game.isGentle && game.seconds >= AIM_GAMES[game.name].seconds) ||
  !game.targets.some((target) => AIM_GAMES[game.name].returns || isStanding(game, target));

export const passTime = (game: AimGame, seconds: number): AimGame =>
  isOver(game) ? game : { ...game, seconds: game.seconds + seconds };

/** One dip of the hook, or one cork. It takes the nearest target in reach. */
export function tryAt(game: AimGame, x: number, y: number): AimGame {
  if (isOver(game)) return game;
  const { reach } = AIM_GAMES[game.name];
  let found: Target | undefined;
  let least = reach;
  for (const target of game.targets) {
    if (!isStanding(game, target)) continue;
    const at = placeOf(game, target.id);
    const away = Math.hypot(at.x - x, at.y - y);
    if (away <= least) [found, least] = [target, away];
  }
  const points = found?.points ?? 0;
  return {
    ...game,
    left: game.left - 1,
    score: game.score + points,
    targets: game.targets.map((target) =>
      target === found ? { ...target, hitAt: game.seconds } : target,
    ),
    last: { x, y, points, at: game.seconds },
  };
}

export const hasWon = ({ name, score, isGentle }: AimGame): boolean =>
  score >= (isGentle ? 1 : AIM_GAMES[name].prizeAt);
