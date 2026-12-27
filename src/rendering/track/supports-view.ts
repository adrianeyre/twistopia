import type { Bent, TrainRoom } from '../../simulation/coaster/supports.ts';
import type { CoasterTheme } from '../../simulation/content/schema.ts';
import type { Vector } from '../../simulation/vector.ts';
import type { Timbers } from './timbers.ts';

/** What holds the track up: timber trestles, or steel columns. */

const BRACE_HEIGHT = 3.4;

const between = (a: Vector, b: Vector, share: number): Vector => ({
  x: a.x + (b.x - a.x) * share,
  y: a.y + (b.y - a.y) * share,
  z: a.z + (b.z - a.z) * share,
});

/** Legs, with braces between them and between each frame and the next. */
export function trestle(
  bents: readonly Bent[],
  room: TrainRoom,
  { supports, braces }: CoasterTheme['track'],
  wood: Timbers,
): void {
  // Inside a loop, the frames stand on both sides of the way in.
  const brace = (from: Vector, to: Vector, width: number, height: number, colour: string) => {
    if (room.isClear(from, to)) wood.bar(from, to, width, height, colour);
  };
  bents.forEach(({ top, right, legs, distance }, index) => {
    const cap = (side: number): Vector =>
      legs.find(
        (leg) => Math.sign((leg.top.x - top.x) * right.x + (leg.top.z - top.z) * right.z) === side,
      )?.top ?? {
        x: top.x + right.x * side * 0.95,
        y: top.y,
        z: top.z + right.z * side * 0.95,
      };
    wood.bar(cap(-1), cap(1), 0.18, 0.2, supports);
    for (const { foot, top: head } of legs)
      wood.bar(foot, head, 0.2, 0.2, supports, { x: right.x, y: 0, z: right.z });
    const [left, other] = legs;
    if (left && other) {
      const tall = top.y - Math.min(left.foot.y, other.foot.y);
      const levels = Math.max(1, Math.round(tall / BRACE_HEIGHT));
      for (let level = 0; level < levels; level++) {
        const [low, high] = [level / levels, (level + 1) / levels];
        const [a, b] = [between(left.foot, left.top, low), between(other.foot, other.top, high)];
        const [c, d] = [between(other.foot, other.top, low), between(left.foot, left.top, high)];
        if (level > 0)
          brace(
            between(left.foot, left.top, low),
            between(other.foot, other.top, low),
            0.1,
            0.18,
            supports,
          );
        if (tall > 1.6) {
          brace(a, b, 0.07, 0.15, braces);
          brace(c, d, 0.07, 0.15, braces);
        }
      }
    }
    // Long rails tie neighbouring frames together, as on a real wooden Coaster.
    const next = bents[index + 1];
    if (!next || next.distance - distance > 8) return;
    for (const leg of legs) {
      const partner = next.legs.reduce<(typeof legs)[number] | undefined>((best, other_) => {
        const gap = Math.hypot(other_.top.x - leg.top.x, other_.top.z - leg.top.z);
        return gap < Math.hypot((best?.top.x ?? 1e6) - leg.top.x, (best?.top.z ?? 1e6) - leg.top.z)
          ? other_
          : best;
      }, undefined);
      if (!partner) continue;
      const tall = (each: typeof leg) => each.top.y - each.foot.y;
      const lowest = Math.min(tall(leg), tall(partner));
      const at = (from: typeof leg, height: number) =>
        between(from.foot, from.top, Math.min(1, height / tall(from)));
      for (let height = BRACE_HEIGHT; height < lowest - 0.8; height += BRACE_HEIGHT) {
        brace(at(leg, height), at(partner, height), 0.1, 0.16, supports);
      }
      if (lowest > 2.4 && index % 2 === 0)
        brace(at(leg, lowest * 0.12), at(partner, lowest * 0.88), 0.08, 0.15, braces);
    }
  });
}

/** Steel columns on concrete feet. A column beside the track holds it with an arm. */
export function columns(
  bents: readonly Bent[],
  { supports, braces }: CoasterTheme['track'],
  { isSmall, hangs }: { readonly isSmall: boolean; readonly hangs: boolean },
  { tubes, painted, stone }: { tubes: Timbers; painted: Timbers; stone: Timbers },
): void {
  for (const { top, legs } of bents) {
    legs.forEach(({ foot, top: head }, index) => {
      const tall = head.y - foot.y;
      // The first leg is the column, and any other leans against it as a prop.
      const width = isSmall ? 0.2 : (0.34 + Math.min(0.24, tall * 0.009)) * (index === 0 ? 1 : 0.7);
      const collar = Math.min(0.5, tall / 3);
      const at = (height: number) => between(foot, head, height / tall);
      tubes.bar(at(-0.4), head, width, width, supports);
      tubes.bar(at(0), at(collar * 0.24), width * 2, width * 2, braces);
      stone.bar(at(-0.4), at(0.07), width * 3, width * 3, '#a9a59b');
      // Long columns are bolted together from shorter ones.
      for (let joint = 6.5; joint < tall - 2 && !isSmall; joint += 6.5) {
        tubes.bar(at(joint - 0.09), at(joint + 0.09), width * 1.5, width * 1.5, braces);
      }
      if (index > 0) return;
      const arm = Math.hypot(top.x - head.x, top.z - head.z);
      const size = isSmall ? 0.14 : 0.26;
      if (arm > 0.3) {
        painted.bar(head, top, size, size * 1.2, supports);
        if (hangs) {
          // The train passes under the arm, so whatever braces it goes over the top.
          const mast = { ...head, y: head.y + 0.3 + arm * 0.42 };
          tubes.bar(head, mast, width, width, supports);
          tubes.bar(mast, between(head, top, 0.86), size * 0.6, size * 0.6, braces);
          return;
        }
        const low = at(Math.max(tall * 0.5, tall - arm * 0.9));
        tubes.bar(low, between(head, top, 0.75), size * 0.7, size * 0.7, braces);
      }
      // A saddle that holds the spine.
      const under = { ...top, y: top.y - 0.06 };
      tubes.bar(
        under,
        { ...top, y: top.y + (isSmall ? 0.1 : 0.16) },
        size * 1.5,
        size * 1.5,
        braces,
      );
    });
  }
}
