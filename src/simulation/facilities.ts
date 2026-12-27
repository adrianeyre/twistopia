import type { PlacedFacility } from './building/objects.ts';
import { STEPS_PER_SECOND, STEP_SECONDS } from './calendar.ts';
import { facilityDefinition } from './content/catalogue.ts';
import { SERVICES, takesRubbish } from './services.ts';
import { buildingsOf, layoutOf } from './state.ts';
import type { FacilityState, ParkState } from './state.ts';
import { sendBackToPath, visitorOf } from './visitors/crowd.ts';
import { moveTowards } from './visitors/visitor.ts';
import type { Visitor } from './visitors/visitor.ts';

export const createFacilityRuntime = (): FacilityState => ({ users: [], used: 0, rubbish: 0 });

/** Finds a place that nobody is using, or undefined if there is none. */
function freePlace(state: ParkState, facility: PlacedFacility): number | undefined {
  const { capacity } = facilityDefinition(facility.definition);
  const taken = new Set(state.facilities[facility.id]?.users.map(({ place }) => place));
  // A bin's capacity is rubbish, not people, and anybody can reach it.
  if (takesRubbish(facilityDefinition(facility.definition).serves)) return taken.size;
  return Array.from({ length: capacity }, (_, place) => place).find((place) => !taken.has(place));
}

/** Sends a Visitor to a Facility from the path in front of it. Returns false if it is full. */
export function enterFacility(
  state: ParkState,
  facility: PlacedFacility,
  visitor: Visitor,
): boolean {
  const layout = layoutOf(state).facility(facility.id);
  const place = freePlace(state, facility);
  if (!layout || place === undefined) return false;
  const target = layout.places[place % layout.places.length];
  if (!target) return false;
  state.facilities[facility.id]?.users.push({ who: visitor.id, place, since: null });
  visitor.activity = 'using';
  visitor.route = [target];
  return true;
}

/** Everybody goes back to the path, for example because the Facility is being removed. */
export function clearFacility(state: ParkState, id: number): void {
  const runtime = state.facilities[id];
  for (const { who } of runtime?.users.splice(0) ?? []) sendBackToPath(state, who);
}

/** Turns somebody at a Facility to face the path, or the Facility itself. */
function face(state: ParkState, facility: PlacedFacility, visitor: Visitor, outwards: boolean) {
  const entry = layoutOf(state).facility(facility.id)?.entry;
  if (entry === undefined) return;
  const middle = layoutOf(state).middleOf(entry);
  const [dx, dz] = [middle.x - visitor.x, middle.z - visitor.z];
  // Everything stands square to the path, so only the longer way matters.
  const [x, z] = Math.abs(dx) > Math.abs(dz) ? [dx, 0] : [0, dz];
  visitor.heading = outwards ? Math.atan2(-x, -z) : Math.atan2(x, z);
}

export function stepFacilities(state: ParkState): void {
  for (const facility of buildingsOf(state)) {
    if (facility.kind !== 'facility') continue;
    const runtime = state.facilities[facility.id];
    if (!runtime || runtime.users.length === 0) continue;
    const { serves, seconds, pose, places } = facilityDefinition(facility.definition);
    const finished = new Set<number>();
    for (const user of runtime.users) {
      const visitor = visitorOf(state, user.who);
      if (!visitor) {
        finished.add(user.who);
        continue;
      }
      if (user.since === null) {
        const target = visitor.route[0];
        if (target && !moveTowards(visitor, target, visitor.pace * STEP_SECONDS)) continue;
        visitor.route = [];
        user.since = state.step;
        visitor.activity = pose === 'sit' ? 'sitting' : pose === 'inside' ? 'inside' : 'using';
        face(state, facility, visitor, pose !== 'stand');
        const turn = places[user.place % places.length]?.turn ?? 0;
        visitor.heading += (turn * Math.PI) / 180;
      }
      if (state.step - user.since < seconds * STEPS_PER_SECOND) continue;
      runtime.used++;
      SERVICES[serves].give(visitor, { state, facility, runtime, visitor });
      finished.add(user.who);
      sendBackToPath(state, user.who);
    }
    if (finished.size > 0) {
      runtime.users.splice(
        0,
        runtime.users.length,
        ...runtime.users.filter(({ who }) => !finished.has(who)),
      );
    }
  }
}
