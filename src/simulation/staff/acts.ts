/**
 * Everybody who can be hired to entertain people. Each has a costume of their own, in the model
 * called `costume-` and their ID. All of them cheer people up equally well, so the Player can
 * choose the ones that suit the park.
 */
const ACT_LIST = [
  { id: 'bear', name: 'Barnaby Bear', does: 'Gives out hugs and balloons.' },
  { id: 'clown', name: 'Coco the Clown', does: 'Honks a horn when nobody expects it.' },
  { id: 'jester', name: 'Jingles the Jester', does: 'Juggles clubs, and drops hardly any.' },
  { id: 'magician', name: 'The Great Alonzo', does: 'Pulls a rabbit out of a hat.' },
  { id: 'pirate', name: 'Captain Saltbeard', does: 'Tells tall tales of the seven seas.' },
  { id: 'fairy', name: 'Fern the Fairy', does: 'Grants wishes, if they are small ones.' },
  { id: 'robot', name: 'Sprocket', does: 'Dances like a robot, being one.' },
  { id: 'astronaut', name: 'Astro Nova', does: 'Walks on the Moon without leaving the park.' },
  { id: 'dinosaur', name: 'Rory Rex', does: 'Roars very politely.' },
  { id: 'penguin', name: 'Pebbles Penguin', does: 'Waddles up and down the queue.' },
  { id: 'lion', name: 'Leo the Lion', does: 'Conducts everybody in a sing-along.' },
  { id: 'superhero', name: 'Captain Comet', does: 'Saves the day, and strikes a pose.' },
  { id: 'wizard', name: 'Wizard Wimble', does: 'Casts spells that nearly work.' },
  { id: 'cowboy', name: 'Dusty Rhodes', does: 'Spins a lasso and tips a hat.' },
  { id: 'one-man-band', name: 'Oompah Otto', does: 'Plays every instrument at once.' },
  { id: 'scarecrow', name: 'Patches', does: 'Scares nobody, not even the crows.' },
  { id: 'unicorn', name: 'Sparkle Unicorn', does: 'Leaves a little glitter everywhere.' },
  { id: 'snowman', name: 'Frosty Flake', does: 'Keeps cool in the longest of queues.' },
  { id: 'knight', name: 'Sir Clankalot', does: 'Guards the queue against dragons.' },
  { id: 'bee', name: 'Buzz Bumble', does: 'Buzzes from one crowd to the next.' },
] as const;

export type ActId = (typeof ACT_LIST)[number]['id'];
export interface Act {
  readonly id: ActId;
  readonly name: string;
  readonly does: string;
}
export const ACTS: readonly Act[] = ACT_LIST;
export const ACT_IDS = ACT_LIST.map(({ id }) => id) as [ActId, ...ActId[]];

export function actOf(id: ActId): Act {
  const act = ACTS.find((each) => each.id === id);
  if (!act) throw new Error(`There is no act called "${id}"`);
  return act;
}
