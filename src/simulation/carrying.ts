import { stallDefinition } from './content/catalogue.ts';
import { PLACES } from './content/schema.ts';
import type { Place, Product } from './content/schema.ts';
import type { ParkState } from './state.ts';

/** What people carry, and where. A thing is named by the Stall that it came from. */

/** Things that a Visitor has for the rest of their visit. Food and drink is not one of them. */
export type Keeps = Readonly<Partial<Record<Exclude<Place, 'hand'>, string>>>;

export interface AvatarItem {
  readonly product: string;
  /** Bites or sips still to take, or null for something that lasts. */
  readonly bites: number | null;
}
/** One thing in each place. */
export type AvatarItems = Readonly<Partial<Record<Place, AvatarItem>>>;

export const productOf = (stall: string): Product => stallDefinition(stall).product;

export const placeOf = (product: Product): Place => ('place' in product ? product.place : 'hand');

/** Everything somebody carries, by the names that Players see. */
export const namesOf = (carried: Readonly<Partial<Record<Place, string>>>): string[] =>
  PLACES.flatMap((place) => {
    const stall = carried[place];
    return stall === undefined ? [] : [productOf(stall).name];
  });

/** Gives the Avatar something. It takes the place of whatever was there before. */
export function giveAvatar(state: ParkState, stall: string): void {
  const product = productOf(stall);
  const bites = 'bites' in product ? product.bites : null;
  const place = placeOf(product);
  // Taken out first, so that the newest thing is always the last in the list.
  discardItem(state, place);
  state.avatarItems = { ...state.avatarItems, [place]: { product: stall, bites } };
}

export function discardItem(state: ParkState, place: Place): string | undefined {
  if (!state.avatarItems[place]) return 'You are not carrying that.';
  const others = { ...state.avatarItems };
  Reflect.deleteProperty(others, place);
  state.avatarItems = others;
  return undefined;
}

/** Takes one bite or sip of whatever is in the Avatar's hand. */
export function takeBite(state: ParkState): string | undefined {
  const { hand } = state.avatarItems;
  if (!hand?.bites) return 'You have nothing to eat or drink.';
  if (state.avatar.status === 'riding') return 'Your things are put away until the ride is over.';
  if (hand.bites === 1) return discardItem(state, 'hand');
  state.avatarItems = { ...state.avatarItems, hand: { ...hand, bites: hand.bites - 1 } };
  return undefined;
}
