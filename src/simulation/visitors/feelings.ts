import { nameOf } from '../building/objects.ts';
import { STEPS_PER_SECOND } from '../calendar.ts';
import { facilityDefinition, stallDefinition } from '../content/catalogue.ts';
import { SERVICE_FOR } from '../facilities.ts';
import type { Service } from '../facilities.ts';
import { makeMess } from '../litter.ts';
import { leaveQueue } from '../rides/operate.ts';
import { buildingsOf, findObject, layoutOf, roll } from '../state.ts';
import type { ParkState } from '../state.ts';
import { weatherNow } from '../weather.ts';
import { sendBackToPath } from './crowd.ts';
import { CHOOSING, NEEDS, NEED_NAMES, reliefFrom, within } from './needs.ts';
import type { NeedName } from './needs.ts';
import { think } from './thoughts.ts';
import type { ThoughtKind } from './thoughts.ts';
import type { Visitor } from './visitor.ts';

/** How Visitors feel. Each one is brought up to date once a second, in turn. */

const FELT: Readonly<Record<NeedName, ThoughtKind>> = {
  hunger: 'hungry',
  thirst: 'thirsty',
  tiredness: 'tired',
  nausea: 'ill',
  toilet: 'needs-toilet',
};
const MISSING: Readonly<Record<NeedName, ThoughtKind>> = {
  hunger: 'no-food',
  thirst: 'no-drink',
  tiredness: 'no-bench',
  nausea: 'no-first-aid',
  toilet: 'no-toilet',
};

/** Activities during which somebody walks about, and can get wet or step in things. */
const isOutAndAbout = ({ activity }: Visitor) =>
  activity === 'walking' || activity === 'returning' || activity === 'queueing';

/** True if the park has something open that meets a need. */
function canMeet(state: ParkState, need: NeedName): boolean {
  const layout = layoutOf(state);
  return buildingsOf(state).some((object) => {
    if (object.kind === 'stall') {
      const { product } = stallDefinition(object.definition);
      const isStocked = (state.stalls[object.id]?.stock ?? 0) > 0;
      const isReached = layout.stall(object.id)?.entry !== undefined;
      return reliefFrom(product, need) >= 20 && object.open && isStocked && isReached;
    }
    if (object.kind !== 'facility' || need === 'hunger' || need === 'thirst') return false;
    const serves: Service = facilityDefinition(object.definition).serves;
    return serves === SERVICE_FOR[need] && layout.facility(object.id)?.entry !== undefined;
  });
}

function stepNeeds(state: ParkState, visitor: Visitor): void {
  const { needs } = visitor;
  let change = 0;
  for (const need of NEED_NAMES) {
    const isResting = need === 'tiredness' && !isOutAndAbout(visitor);
    if (!isResting) needs[need] = within(needs[need] + NEEDS.perMinute[need] / 60);
    if (needs[need] < NEEDS.badAt) continue;
    change -= NEEDS.badPerMinute / 60;
    // Most of the time there is something else to think about.
    if (roll(state) > 0.08) continue;
    if (canMeet(state, need)) think(state, visitor, FELT[need]);
    else if (think(state, visitor, MISSING[need])) change += NEEDS.events.missingFacility;
  }
  // Waiting in a queue has its own effect, so nobody cheers up there.
  if (change === 0 && visitor.activity !== 'queueing') {
    const drift = NEEDS.driftPerMinute / 60;
    const away = NEEDS.usualHappiness - visitor.happiness;
    change = Math.sign(away) * Math.min(Math.abs(away), drift);
  }
  if (weatherNow(state) === 'rainy' && isOutAndAbout(visitor)) {
    change += NEEDS.events.rainPerMinute / 60;
    if (roll(state) < 0.01) think(state, visitor, 'wet');
  }
  visitor.happiness = within(visitor.happiness + change);
}

/** Somebody who feels very ill may not reach first aid in time. */
function stepNausea(state: ParkState, visitor: Visitor): void {
  if (visitor.activity !== 'walking' || visitor.needs.nausea < NEEDS.illAt) return;
  if (roll(state) > 0.05) return;
  visitor.needs.nausea = within(visitor.needs.nausea - 45);
  visitor.happiness = within(visitor.happiness + NEEDS.events.beingIll);
  makeMess(state, visitor.previous, 'sick');
}

/** Waiting is dull, but less so with something to look at. */
function stepWaiting(state: ParkState, visitor: Visitor): void {
  if (visitor.activity !== 'queueing' || visitor.goal.kind !== 'attraction') return;
  const { id } = visitor.goal;
  const decorated = layoutOf(state).attraction(id)?.decorated ?? 0;
  const isEntertained = state.step - visitor.entertainedAt < 2 * STEPS_PER_SECOND;
  const pace =
    (1 - decorated * CHOOSING.decorations) * (isEntertained ? 1 - CHOOSING.entertainer : 1);
  visitor.waited += pace;
  visitor.happiness = within(visitor.happiness - (CHOOSING.waitingPerMinute / 60) * pace);
  if (visitor.waited < visitor.patience) return;
  const object = findObject(state, id);
  think(state, visitor, 'gave-up', object ? nameOf(object) : 'that Ride');
  visitor.happiness = within(visitor.happiness + NEEDS.events.gaveUpQueue);
  // They do not go straight back to the same queue.
  visitor.lastRide = id;
  leaveQueue(state, visitor.id);
  sendBackToPath(state, visitor.id);
}

/** Finished treats leave rubbish, which is dropped if no bin turns up in time. */
function stepRubbish(state: ParkState, visitor: Visitor): void {
  if (visitor.dropAt === null || state.step < visitor.dropAt) return;
  // Somebody on the way to a bin holds on to it.
  if (visitor.activity !== 'walking' || visitor.goal.kind === 'facility') return;
  visitor.dropAt = null;
  think(state, visitor, 'no-bin');
  makeMess(state, visitor.previous, 'litter');
}

export function stepFeelings(state: ParkState): void {
  // `leaveQueue` never changes the list of Visitors, so it is safe to walk through it.
  for (const visitor of state.visitors) {
    if ((state.step + visitor.id) % STEPS_PER_SECOND !== 0) continue;
    if (visitor.activity === 'arriving' || visitor.activity === 'departing') continue;
    stepNeeds(state, visitor);
    stepNausea(state, visitor);
    stepWaiting(state, visitor);
    stepRubbish(state, visitor);
    if (visitor.happiness < NEEDS.leaveBelow && visitor.goHomeAt > state.step) {
      think(state, visitor, 'leaving');
      visitor.goHomeAt = state.step;
    }
  }
}
