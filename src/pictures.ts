import { addressOf } from './addresses.ts';
import type { Buildable } from './simulation/building/objects.ts';
import type { LandAction } from './simulation/building/land.ts';
import { COASTER_STYLES } from './simulation/coaster/styles.ts';
import { START_BUILDINGS } from './simulation/coaster/stations.ts';
import type { CoasterStyleName } from './simulation/coaster/styles.ts';
import {
  BLUEPRINTS,
  FACILITIES,
  RIDES,
  SCENERY,
  STALLS,
  THEMES,
} from './simulation/content/catalogue.ts';
import { ACT_IDS } from './simulation/staff/acts.ts';
import type { ActId } from './simulation/staff/acts.ts';
import type { Role } from './simulation/staff/staff.ts';

/** The size of every picture, in pixels. A menu shows it at about half this size. */
export const PICTURE = { width: 800, height: 500 } as const;

/** Anything that a menu shows a picture of. */
export type Subject =
  | { readonly kind: 'place'; readonly item: Buildable }
  | { readonly kind: 'land'; readonly action: LandAction | 'lake' | 'fill' }
  /** The building that a Coaster starts from. */
  | { readonly kind: 'station'; readonly station: string }
  | { readonly kind: 'zone'; readonly theme: string | null }
  | { readonly kind: 'staff'; readonly role: Role; readonly act: ActId | null };

/** The name of a picture's file, or undefined for a design that only this Player has. */
export function pictureName(subject: Subject): string | undefined {
  switch (subject.kind) {
    case 'land':
      return `land-${subject.action}`;
    case 'station':
      return `station-${subject.station}`;
    case 'zone':
      return `zone-${subject.theme ?? 'none'}`;
    case 'staff':
      return `staff-${subject.act ?? subject.role}`;
    case 'place': {
      const { item } = subject;
      if (item.kind === 'saved-blueprint') return undefined;
      return item.kind === 'new-coaster'
        ? `new-coaster-${item.style}`
        : `${item.kind}-${item.definition}`;
    }
  }
}

export function pictureOf(subject: Subject): string | undefined {
  const name = pictureName(subject);
  return name && addressOf(`pictures/${name}.webp`);
}

const placed =
  (kind: 'ride' | 'stall' | 'facility' | 'scenery' | 'blueprint') =>
  ({ id }: { readonly id: string }): Subject => ({
    kind: 'place',
    item: { kind, definition: id },
  });

/** Everything that needs a picture. A new definition is in this list by itself. */
export const everySubject = (): Subject[] => [
  ...(['raise', 'lower', 'flatten', 'lake', 'fill'] as const).map((action): Subject => ({
    kind: 'land',
    action,
  })),
  ...RIDES.map(placed('ride')),
  ...BLUEPRINTS.map(placed('blueprint')),
  ...(Object.keys(COASTER_STYLES) as CoasterStyleName[]).map((style): Subject => ({
    kind: 'place',
    item: { kind: 'new-coaster', style },
  })),
  ...START_BUILDINGS.map(({ id }): Subject => ({ kind: 'station', station: id })),
  ...STALLS.map(placed('stall')),
  ...FACILITIES.map(placed('facility')),
  ...SCENERY.map(placed('scenery')),
  ...[...THEMES.map(({ id }) => id), null].map((theme): Subject => ({ kind: 'zone', theme })),
  ...(['mechanic', 'cleaner'] as const).map((role): Subject => ({
    kind: 'staff',
    role,
    act: null,
  })),
  ...ACT_IDS.map((act): Subject => ({ kind: 'staff', role: 'entertainer', act })),
];
