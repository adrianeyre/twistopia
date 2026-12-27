/**
 * The light and the weather in this frame. The park sets them once, before anything is drawn. The
 * model viewer leaves them alone, which gives a clear morning.
 */
export const conditions = {
  /** The step to take the time of day from, with a fraction. Undefined for a fixed sun. */
  step: undefined as number | undefined,
  /** From 0 in the day to 1 at night. */
  darkness: 0,
  /** From 0 for a clear sky to 1 for full cloud. */
  overcast: 0,
  /** From 0 to 1. */
  rain: 0,
  /** How far the park has changed for each seasonal event, from 0 to 1. */
  halloween: 0,
  christmas: 0,
  /** Counts every firework that has opened, so that each can be heard. */
  bursts: 0,
  /** From 0 in the open air to 1 well inside a building, where daylight does not reach. */
  indoors: 0,
  /** How well lit the building that the camera is in, or was last in, is. From 0 to 1. */
  brightness: 0,
};
