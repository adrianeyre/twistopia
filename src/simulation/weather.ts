import type { Attraction, PlacedStall } from './building/objects.ts';
import { STEPS_PER_MONTH } from './calendar.ts';
import { styleOf } from './coaster/styles.ts';
import { rideDefinition, stallDefinition } from './content/catalogue.ts';
import { roll } from './state.ts';
import type { ParkState } from './state.ts';

export type WeatherKind = 'sunny' | 'cloudy' | 'rainy';

/** One stretch of the same weather. */
export interface Spell {
  readonly kind: WeatherKind;
  /** The step on which it ends. */
  readonly until: number;
}

/** The first spell is the weather now. The others are the forecast. */
export type Weather = readonly Spell[];

/** Every setting for the weather. */
export const WEATHER_SETTINGS = {
  /** The shortest and longest spells, as shares of a month. */
  shortest: 0.12,
  longest: 0.4,
  /** Spells to forecast after the one now. */
  forecast: 3,
  /** How many Visitors come, where 1 is normal. */
  visitors: { sunny: 1.1, cloudy: 1, rainy: 0.75 },
  /** How much people still want to ride in the rain, where 1 is just as much as ever. */
  rideInRain: 0.7,
  coasterInRain: 0.3,
  /** For a Coaster in a building of its own, which is a good place to be. */
  indoorCoasterInRain: 1.4,
} as const;

/** What can follow each kind of weather. Repeats make a kind more likely. */
const FOLLOWS: Readonly<Record<WeatherKind, readonly WeatherKind[]>> = {
  sunny: ['cloudy', 'cloudy', 'rainy'],
  cloudy: ['sunny', 'sunny', 'rainy'],
  rainy: ['cloudy', 'cloudy', 'sunny'],
};

export const WEATHER_NAMES: Readonly<Record<WeatherKind, string>> = {
  sunny: 'Sunny',
  cloudy: 'Cloudy',
  rainy: 'Rainy',
};

export const weatherNow = ({ weather }: Pick<ParkState, 'weather'>): WeatherKind =>
  weather[0]?.kind ?? 'sunny';

/** Keeps the forecast full. The rolls come from the park's own generator, so it can be repeated. */
export function stepWeather(state: ParkState): void {
  const { shortest, longest, forecast } = WEATHER_SETTINGS;
  const current = state.weather.filter(({ until }) => until > state.step);
  if (current.length === state.weather.length && current.length > forecast) return;
  const spells = [...current];
  while (spells.length <= forecast) {
    const last = spells.at(-1);
    const next = last ? FOLLOWS[last.kind] : (['sunny'] as const);
    const kind = next[Math.floor(roll(state) * next.length)] ?? 'sunny';
    const share = shortest + roll(state) * (longest - shortest);
    spells.push({ kind, until: (last?.until ?? state.step) + Math.round(share * STEPS_PER_MONTH) });
  }
  state.weather = spells;
}

/** How much people want to go on a Ride in this weather. 1 is normal. */
export function rideDemand(object: Attraction, weather: WeatherKind): number {
  if (weather !== 'rainy') return 1;
  if (object.kind === 'coaster') {
    return styleOf(object.style).shed
      ? WEATHER_SETTINGS.indoorCoasterInRain
      : WEATHER_SETTINGS.coasterInRain;
  }
  return rideDefinition(object.definition).inRain ?? WEATHER_SETTINGS.rideInRain;
}

export const stallDemand = (stall: PlacedStall, weather: WeatherKind): number =>
  stallDefinition(stall.definition).product.demand[weather];
