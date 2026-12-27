/**
 * A closed course for cars to drive round. It is a polygon whose corners are rounded off, so it is
 * made of straight lines and arcs. It is measured in metres from the end of its first side.
 */

interface Corner {
  readonly x: number;
  readonly z: number;
  readonly radius: number;
}

export interface CourseShape {
  /** The rounded corners, in the order that cars reach them. */
  readonly corners: readonly Corner[];
  /** Rises in the ground. `at` is where the middle of one is, along the course. */
  readonly humps?:
    | readonly { readonly at: number; readonly length: number; readonly height: number }[]
    | undefined;
}

export interface CoursePoint {
  readonly x: number;
  readonly z: number;
  /** Radians. 0 faces -Z, and positive turns left. */
  readonly heading: number;
  /** Radians turned to the left in each metre. */
  readonly bend: number;
}

export interface Course {
  readonly length: number;
  at(metres: number): CoursePoint;
  /** How far the ground has risen. */
  heightAt(metres: number): number;
  /** Finds the nearest place on the course to a point, starting from a place that is close to it. */
  nearest(x: number, z: number, from: number): { readonly metres: number; readonly right: number };
}

/** Metres between the points that are worked out in advance. */
const SPACING = 0.1;
/** Bends are eased in and out over this distance each way, as a driver would. */
const EASE = 0.6;

export const wrapAngle = (angle: number): number => Math.atan2(Math.sin(angle), Math.cos(angle));
export const wrapMetres = (metres: number, length: number): number =>
  ((metres % length) + length) % length;

type Flat = readonly [x: number, z: number];

/** Points along the outline, close enough together to join with straight lines. */
function trace({ corners }: CourseShape): Flat[] {
  const count = corners.length;
  const points: Flat[] = [];
  // Beginning with the second corner puts the first side last, so that it ends at 0 metres.
  for (let index = 1; index <= count; index++) {
    const [before, corner, after] = [index - 1, index, index + 1].map(
      (each) => corners[each % count],
    ) as [Corner, Corner, Corner];
    const { x, z, radius } = corner;
    const unit = (to: { x: number; z: number }): Flat => {
      const size = Math.hypot(to.x - x, to.z - z);
      return [(to.x - x) / size, (to.z - z) / size];
    };
    const [a, b] = [unit(before), unit(after)];
    const half = Math.acos(Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1]))) / 2;
    const middle: Flat = [a[0] + b[0], a[1] + b[1]];
    const size = Math.hypot(...middle);
    const away = radius / Math.sin(half);
    const centre: Flat = [x + (middle[0] / size) * away, z + (middle[1] / size) * away];
    const reach = radius / Math.tan(half);
    const [start, end] = [a, b].map(([ax, az]) =>
      Math.atan2(z + az * reach - centre[1], x + ax * reach - centre[0]),
    ) as [number, number];
    const turned = wrapAngle(end - start);
    const steps = Math.max(2, Math.ceil((Math.abs(turned) * radius) / 0.02));
    for (let step = 0; step <= steps; step++) {
      const angle = start + (turned * step) / steps;
      points.push([centre[0] + Math.cos(angle) * radius, centre[1] + Math.sin(angle) * radius]);
    }
  }
  return points;
}

/** The distance along a side that rounding one corner uses up. */
export function cornerReach({ corners }: CourseShape, index: number): number {
  const count = corners.length;
  const [before, corner, after] = [index + count - 1, index, index + 1].map(
    (each) => corners[each % count],
  ) as [Corner, Corner, Corner];
  const [ax, az, bx, bz] = [
    before.x - corner.x,
    before.z - corner.z,
    after.x - corner.x,
    after.z - corner.z,
  ];
  const angle = Math.acos((ax * bx + az * bz) / (Math.hypot(ax, az) * Math.hypot(bx, bz)));
  return corner.radius / Math.tan(angle / 2);
}

function build(shape: CourseShape): Course {
  const outline = trace(shape);
  const along = [0];
  for (let index = 1; index <= outline.length; index++) {
    const [a, b] = [outline[index - 1], outline[index % outline.length]] as [Flat, Flat];
    along.push((along[index - 1] as number) + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const length = along.at(-1) as number;
  const count = Math.round(length / SPACING);
  const gap = length / count;
  const [xs, zs] = [new Float64Array(count), new Float64Array(count)];
  let side = 0;
  for (let index = 0; index < count; index++) {
    while ((along[side + 1] as number) <= index * gap) side++;
    const [a, b] = [outline[side], outline[(side + 1) % outline.length]] as [Flat, Flat];
    const [from, to] = [along[side] as number, along[side + 1] as number];
    const share = to > from ? (index * gap - from) / (to - from) : 0;
    xs[index] = a[0] + (b[0] - a[0]) * share;
    zs[index] = a[1] + (b[1] - a[1]) * share;
  }
  const near = (list: Float64Array, index: number) => list[(index + count) % count] as number;
  // The way from a little behind to a little ahead, which eases into each bend.
  const reach = Math.round(EASE / gap);
  const headings = new Float64Array(count).map((_, index) =>
    Math.atan2(
      near(xs, index - reach) - near(xs, index + reach),
      near(zs, index - reach) - near(zs, index + reach),
    ),
  );
  const bends = headings.map(
    (_, index) =>
      wrapAngle(near(headings, index + reach) - near(headings, index - reach)) / (2 * reach * gap),
  );

  const at = (metres: number): CoursePoint => {
    const place = wrapMetres(metres, length) / gap;
    const index = Math.floor(place) % count;
    const share = place - Math.floor(place);
    const between = (list: Float64Array) =>
      near(list, index) + (near(list, index + 1) - near(list, index)) * share;
    const heading = near(headings, index);
    return {
      x: between(xs),
      z: between(zs),
      heading: heading + wrapAngle(near(headings, index + 1) - heading) * share,
      bend: between(bends),
    };
  };
  return {
    length,
    at,
    heightAt: (metres) =>
      (shape.humps ?? []).reduce((sum, hump) => {
        const off = wrapMetres(metres - hump.at + length / 2, length) - length / 2;
        const share = Math.min(1, Math.abs(off) / (hump.length / 2));
        return sum + (hump.height * (1 + Math.cos(share * Math.PI))) / 2;
      }, 0),
    nearest(x, z, from) {
      let metres = from;
      for (let round = 0; round < 3; round++) {
        const { x: cx, z: cz, heading, bend } = at(metres);
        const [fx, fz] = [-Math.sin(heading), -Math.cos(heading)];
        const ahead = (x - cx) * fx + (z - cz) * fz;
        const right = (z - cz) * fx - (x - cx) * fz;
        metres += ahead / Math.max(0.3, 1 + bend * right);
      }
      const { x: cx, z: cz, heading } = at(metres);
      return { metres, right: (x - cx) * Math.cos(heading) - (z - cz) * Math.sin(heading) };
    },
  };
}

const known = new WeakMap<CourseShape, Course>();

export function courseOf(shape: CourseShape): Course {
  let course = known.get(shape);
  if (!course) known.set(shape, (course = build(shape)));
  return course;
}
