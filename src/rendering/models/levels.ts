/**
 * Which detail level to draw. Sizes are shares of the screen's height, so the choice follows what
 * the Player can really see, whatever the zoom or field of view.
 */
export const LEVEL_SIZES = [0.42, 0.11] as const;
/** A model must grow this much past a limit before it changes back, so it never flickers. */
const STICKINESS = 1.18;
/** How long one level takes to give way to another. */
export const FADE_SECONDS = 0.45;

export function sizeOnScreen(radius: number, distance: number, fieldOfView: number): number {
  const reach = Math.tan((fieldOfView * Math.PI) / 360) * Math.max(distance, 0.01);
  return radius / reach;
}

export function chooseLevel(
  size: number,
  current: number | undefined,
  levels: number,
  limits: readonly number[] = LEVEL_SIZES,
): number {
  let level = 0;
  limits.forEach((limit, index) => {
    // Moving to a finer level than the current one takes a little extra size.
    const needed = current !== undefined && current > index ? limit * STICKINESS : limit;
    if (size < needed) level = index + 1;
  });
  return Math.min(level, levels - 1);
}

export interface LevelFade {
  level: number;
  /** The level being replaced, if any. */
  before: number | undefined;
  /** From 0 to 1. */
  progress: number;
}

/** Moves one object's detail level on by a frame. */
export function stepLevel(
  fade: LevelFade | undefined,
  wanted: (current: number | undefined) => number,
  seconds: number,
): LevelFade {
  // The first time an object is seen, there is nothing to change from.
  if (!fade) return { level: wanted(undefined), before: undefined, progress: 1 };
  if (fade.before !== undefined) {
    fade.progress += seconds / FADE_SECONDS;
    if (fade.progress >= 1) {
      fade.before = undefined;
      fade.progress = 1;
    }
    return fade;
  }
  const next = wanted(fade.level);
  if (next !== fade.level) {
    fade.before = fade.level;
    fade.level = next;
    fade.progress = 0;
  }
  return fade;
}
