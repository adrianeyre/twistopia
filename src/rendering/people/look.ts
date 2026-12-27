import { Color } from 'three';
import type { ActId } from '../../simulation/staff/acts.ts';
import type { Role } from '../../simulation/staff/staff.ts';

/** How one person looks. It follows from their number, so it never needs saving or sending. */
export interface Look {
  /** 1 is a typical adult. */
  readonly size: number;
  readonly headSize: number;
  readonly build: number;
  readonly skin: Color;
  readonly hair: Color;
  readonly hairStyle: string;
  readonly top: Color;
  readonly bottoms: Color;
  readonly shoes: Color;
  readonly extra: Color;
  readonly longSleeves: boolean;
  readonly legs: 'trousers' | 'shorts' | 'skirt';
  readonly cap: boolean;
  readonly glasses: boolean;
  readonly backpack: boolean;
  /** Part of a staff uniform. */
  readonly wears?: 'hard-hat' | 'tabard' | undefined;
  readonly costume?: Costume;
}

/** What one job, or one entertainer, puts on over plain clothes. */
export interface Costume {
  /** A model whose parts are named after the joints that they hang from. */
  readonly model: string;
  /** A model to carry. Left out, the costume brings a `prop` of its own. */
  readonly tool?: string;
  /** Long things are held low, with a straight arm, and small ones up in front. */
  readonly hold: 'low' | 'high';
  /** `face` for a costume with a whole head, and `hair` for one with a hood or a helmet. */
  readonly hides?: 'face' | 'hair';
  /** The clothes under the costume, which show at its edges. */
  readonly top: string;
  readonly bottoms: string;
  readonly shoes: string;
  /** Gloves or paws. Left out, the hands are bare. */
  readonly hands?: string;
  readonly hair?: string;
  readonly hairStyle?: (typeof HAIR_STYLES)[number];
}

const paints = (...colours: string[]) => colours.map((colour) => new Color(colour));
const SKIN = paints('#f3cdb0', '#e6b48f', '#d59b72', '#b97c53', '#8f5a3a', '#6b412a', '#4e2f20');
const HAIR = paints(
  '#231a16',
  '#3b271b',
  '#5c3a22',
  '#8a5a2f',
  '#c79a55',
  '#a8452a',
  '#8d8a86',
  '#d9d4ca',
);
const TOPS = paints(
  ...['#c8402f', '#e08a2c', '#e9c24a', '#4c9a57', '#2f8f9a', '#2f66b0', '#6a4fa3', '#c9588c'],
  ...['#f1ece0', '#39434f', '#8fb7d6', '#a9c77b'],
);
const BOTTOMS = paints('#31425f', '#4a5f86', '#2c2f36', '#8a7a5c', '#6d4b38', '#58684c', '#9b9a94');
const SHOES = paints('#f0ece2', '#2a2a2e', '#a8432f', '#3c6ea8', '#7a5a3c');
const HAIR_STYLES = ['hair-short', 'hair-long', 'hair-tail', 'hair-curly'] as const;

/** A spread of numbers from 0 to 1 that is always the same for the same person. */
function chances(id: number): () => number {
  let state = Math.imul(id + 1, 0x9e3779b1) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

const AVATAR_LOOK: Look = {
  size: 1.02,
  headSize: 1,
  build: 1,
  skin: SKIN[2] as Color,
  hair: HAIR[1] as Color,
  hairStyle: 'hair-short',
  top: new Color('#2a8f9c'),
  bottoms: new Color('#33415c'),
  shoes: new Color('#f0ece2'),
  extra: new Color('#e5533d'),
  longSleeves: false,
  legs: 'trousers',
  cap: true,
  glasses: false,
  backpack: true,
};

/** More than can be in a park at once. */
export const LOOKS_KEPT = 2_500;
const known = new Map<number, Look>();
export const looksKept = (): number => known.size;

export function lookOf(id: number): Look {
  if (id === 0) return AVATAR_LOOK;
  const before = known.get(id);
  if (before) return before;
  const chance = chances(id);
  const from = <T>(items: readonly T[]): T => items[Math.floor(chance() * items.length)] as T;
  const isChild = chance() < 0.24;
  const legs = chance();
  const look: Look = {
    size: isChild ? 0.66 + chance() * 0.16 : 0.92 + chance() * 0.14,
    // Children have larger heads for their height.
    headSize: isChild ? 1.24 : 1,
    build: isChild ? 0.96 + chance() * 0.12 : 0.9 + chance() * 0.3,
    skin: from(SKIN),
    hair: from(isChild ? HAIR.slice(0, 6) : HAIR),
    hairStyle: from(HAIR_STYLES),
    top: from(TOPS),
    bottoms: from(BOTTOMS),
    shoes: from(SHOES),
    extra: from(TOPS),
    longSleeves: chance() < 0.3,
    legs: legs < 0.5 ? 'trousers' : legs < 0.84 ? 'shorts' : 'skirt',
    cap: chance() < 0.2,
    glasses: chance() < 0.18,
    backpack: chance() < 0.16,
  };
  known.set(id, look);
  // Visitors come and go for as long as a park is open. The oldest have most likely gone home, and
  // anybody who has not looks just the same when this is worked out again.
  const [oldest] = known.keys();
  if (known.size > LOOKS_KEPT && oldest !== undefined) known.delete(oldest);
  return look;
}

/** What staff wear and carry. Each job has its own colour, shape and tool, so none look alike. */
const UNIFORMS = {
  mechanic: {
    model: 'costume-mechanic',
    tool: 'toolbox',
    hold: 'low',
    top: '#2b5d9b',
    bottoms: '#2b5d9b',
    shoes: '#5c3a22',
    hands: '#e2b04a',
  },
  cleaner: {
    model: 'costume-cleaner',
    tool: 'broom',
    hold: 'low',
    top: '#e8e4d8',
    bottoms: '#3d4a3f',
    shoes: '#2f6f41',
    hands: '#f2b832',
  },
} as const satisfies Record<Exclude<Role, 'entertainer'>, Costume>;
/** The parts of a uniform that every person's model already has. */
const EXTRAS = {
  mechanic: { wears: 'hard-hat', trim: '#f2b32a' },
  cleaner: { wears: 'tabard', trim: '#3f9b57' },
  entertainer: { wears: undefined, trim: '#f3c14b' },
} as const;

const plain = (
  id: ActId,
  hold: Costume['hold'],
  [top, bottoms, shoes, hands]: readonly [string, string, string, string?],
  more: Partial<Costume> = {},
): Costume => ({
  model: `costume-${id}`,
  hold,
  top,
  bottoms,
  shoes,
  ...(hands && { hands }),
  ...more,
});
/** Somebody whose whole body is one colour, under a head that covers their own. */
const animal = (id: ActId, hold: Costume['hold'], fur: string, paws = fur, more = {}): Costume =>
  plain(id, hold, [fur, fur, paws, paws], { hides: 'face', ...more });

const COSTUMES: Readonly<Record<ActId, Costume>> = {
  bear: animal('bear', 'low', '#b9733a', '#b9733a', { tool: 'balloon-bunch' }),
  clown: plain('clown', 'high', ['#f6c02c', '#f6c02c', '#d8322a', '#fbf6ee'], { hides: 'hair' }),
  jester: plain('jester', 'high', ['#5b2f98', '#5b2f98', '#f2bd3e', '#f6efe2'], { hides: 'hair' }),
  magician: plain('magician', 'high', ['#1d1b22', '#1d1b22', '#17151a', '#f8f4ea'], {
    hair: '#231a16',
    hairStyle: 'hair-short',
  }),
  pirate: plain('pirate', 'high', ['#8e1f2b', '#3a4468', '#221d20'], {
    hair: '#d9d4ca',
    hairStyle: 'hair-short',
  }),
  fairy: plain('fairy', 'high', ['#fbeef4', '#f7dcea', '#4fae6a'], {
    hair: '#a8452a',
    hairStyle: 'hair-long',
  }),
  robot: animal('robot', 'low', '#4b5963', '#b9c7cf'),
  astronaut: animal('astronaut', 'low', '#f3f4f2', '#9aa5ad'),
  dinosaur: animal('dinosaur', 'high', '#4fa94d'),
  penguin: animal('penguin', 'high', '#28344e'),
  lion: animal('lion', 'high', '#dda047', '#fbf8f0'),
  superhero: plain('superhero', 'high', ['#1f56b8', '#1f56b8', '#d42d32', '#d42d32'], {
    hair: '#231a16',
    hairStyle: 'hair-short',
  }),
  wizard: plain('wizard', 'low', ['#3b3490', '#2c2770', '#6b4426'], {
    hair: '#d9d4ca',
    hairStyle: 'hair-long',
  }),
  cowboy: plain('cowboy', 'high', ['#c9322c', '#3b5a86', '#5d3419'], { hairStyle: 'hair-short' }),
  'one-man-band': plain('one-man-band', 'high', ['#fbf6ea', '#4b3a5e', '#241d1c'], {
    hair: '#a8452a',
    hairStyle: 'hair-short',
  }),
  scarecrow: animal('scarecrow', 'low', '#b5482f', '#e8c04c', {
    bottoms: '#4c6489',
    shoes: '#6b4a2f',
  }),
  unicorn: animal('unicorn', 'high', '#fbf7f8', '#c9a4e8'),
  snowman: animal('snowman', 'low', '#f4f8fb', '#2f8a55'),
  knight: plain('knight', 'low', ['#59656e', '#59656e', '#59656e', '#59656e'], { hides: 'hair' }),
  bee: animal('bee', 'high', '#2b2422'),
};

export const costumeOf = (role: Role, act: ActId | null | undefined): Costume =>
  role === 'entertainer' ? COSTUMES[act ?? 'bear'] : UNIFORMS[role];

const staff = new Map<string, Look>();
export function staffLook(id: number, role: Role, act?: ActId | null): Look {
  const key = `${act ?? role} ${id}`;
  let look = staff.get(key);
  if (!look) {
    const costume = costumeOf(role, act);
    const { wears, trim } = EXTRAS[role];
    // Far from the numbers of real Visitors, so that nobody has a double.
    const person = lookOf(1_000_000 + id);
    // Big curls would come through a hat.
    const own = person.hairStyle === 'hair-curly' ? 'hair-short' : person.hairStyle;
    look = {
      ...person,
      size: 0.96 + (id % 5) * 0.02,
      // Costumes are made to one width, and a slightly larger head is easier to see over a crowd.
      build: 1,
      headSize: 1.1,
      hair: costume.hair ? new Color(costume.hair) : person.hair,
      hairStyle: costume.hairStyle ?? own,
      top: new Color(costume.top),
      bottoms: new Color(costume.bottoms),
      shoes: new Color(costume.shoes),
      extra: new Color(trim),
      longSleeves: true,
      legs: 'trousers',
      cap: false,
      glasses: false,
      backpack: false,
      wears,
      costume,
    };
    staff.set(key, look);
  }
  return look;
}
