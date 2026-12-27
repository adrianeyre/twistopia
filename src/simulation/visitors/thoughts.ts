import type { ParkState } from '../state.ts';
import type { Visitor } from './visitor.ts';

/** Everything that a Visitor can think. `about` is the name of a Ride, Stall or other thing. */
const TEXTS = {
  hungry: () => 'I am hungry.',
  thirsty: () => 'I am thirsty.',
  tired: () => 'My feet hurt. I need to sit down.',
  'needs-toilet': () => 'I need the toilet.',
  ill: () => 'I feel ill.',
  'no-food': () => 'I cannot find anything to eat.',
  'no-drink': () => 'I cannot find anything to drink.',
  'no-toilet': () => 'I cannot find a toilet.',
  'no-bench': () => 'There is nowhere to sit down.',
  'no-bin': () => 'There is nowhere to put my rubbish.',
  'no-first-aid': () => 'I feel ill, and there is no first aid here.',
  'no-map': () => 'This park is big. I wish there was a map.',
  'found-map': () => 'Now I know where everything is.',
  litter: () => 'This path is dirty.',
  sick: () => 'Somebody has been ill on this path.',
  'great-ride': (about: string) => `${about} was great.`,
  'too-intense': (about: string) => `${about} was too intense for me.`,
  'too-gentle': (about: string) => `${about} was too gentle for me.`,
  'nothing-for-me': () => 'There are no Rides here that I like.',
  'too-dear': (about: string) => `${about} costs too much.`,
  'long-queue': (about: string) => `The queue for ${about} is too long.`,
  'gave-up': (about: string) => `I have waited too long for ${about}.`,
  broken: (about: string) => `${about} broke down before I could ride it.`,
  'sold-out': (about: string) => `${about} has nothing left to sell.`,
  treat: (about: string) => `That was good value from ${about}.`,
  won: (about: string) => `I won a prize at ${about}!`,
  'nearly-won': (about: string) => `I nearly won at ${about}. That was fun.`,
  keepsake: (about: string) => `I love what I bought from ${about}.`,
  entertained: () => 'That entertainer is fun.',
  fireworks: () => 'What beautiful fireworks!',
  overtaken: () => 'People with fast passes keep going in front of me.',
  wet: () => 'I am getting wet.',
  leaving: () => 'I am not enjoying this. I am going home.',
} as const satisfies Record<string, (about: string) => string>;

export type ThoughtKind = keyof typeof TEXTS;
export const THOUGHT_KINDS = Object.keys(TEXTS) as ThoughtKind[];

export interface Thought {
  readonly kind: ThoughtKind;
  readonly about: string;
  readonly step: number;
}

/** The happy ones. The others are things that the Player could put right. */
const GOOD: ReadonlySet<ThoughtKind> = new Set([
  'great-ride',
  'treat',
  'entertained',
  'found-map',
  'won',
  'nearly-won',
  'keepsake',
  'fireworks',
]);

const KEPT = 6;
/** A Visitor does not think the same thing again for this long, in steps. */
const REPEAT_AFTER = 40 * 60;

export const thoughtText = ({ kind, about }: Pick<Thought, 'kind' | 'about'>): string =>
  TEXTS[kind](about);
export const isGoodThought = ({ kind }: Pick<Thought, 'kind'>): boolean => GOOD.has(kind);

/** Remembers a thought, newest first. Returns false if they were already thinking it. */
export function think(
  { step }: Pick<ParkState, 'step'>,
  visitor: Visitor,
  kind: ThoughtKind,
  about = '',
): boolean {
  const isRepeat = visitor.thoughts.some(
    (thought) =>
      thought.kind === kind && thought.about === about && step - thought.step < REPEAT_AFTER,
  );
  if (isRepeat) return false;
  visitor.thoughts = [{ kind, about, step }, ...visitor.thoughts].slice(0, KEPT);
  return true;
}

export interface ThoughtCount {
  readonly text: string;
  readonly good: boolean;
  /** How many Visitors in the park have it on their mind. */
  readonly count: number;
}

/** Thoughts older than this no longer count, in steps. */
const RECENT = 90 * 60;

/** How many things have gone wrong for a Visitor lately. */
export const complaintsOf = (
  { step }: Pick<ParkState, 'step'>,
  { thoughts }: Pick<Visitor, 'thoughts'>,
): number =>
  thoughts.filter((thought) => !isGoodThought(thought) && step - thought.step < RECENT).length;

/** The most common thoughts in the park now, with the most common first. */
export function commonThoughts({ visitors, step }: ParkState, most = 8): ThoughtCount[] {
  const counts = new Map<string, { text: string; good: boolean; count: number }>();
  for (const { thoughts } of visitors) {
    for (const text of new Set(
      thoughts.filter((thought) => step - thought.step < RECENT).map(thoughtText),
    )) {
      const known = counts.get(text);
      if (known) known.count++;
      else {
        const thought = thoughts.find((each) => thoughtText(each) === text) as Thought;
        counts.set(text, { text, good: isGoodThought(thought), count: 1 });
      }
    }
  }
  return [...counts.values()]
    .sort((a, b) => b.count - a.count || a.text.localeCompare(b.text))
    .slice(0, most);
}
