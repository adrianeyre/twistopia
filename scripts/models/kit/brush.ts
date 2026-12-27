import {
  BoxGeometry,
  CatmullRomCurve3,
  ConeGeometry,
  CylinderGeometry,
  OctahedronGeometry,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three';
import type { MaterialName } from '../../../src/rendering/material-names.ts';
import { cutout, soft } from './buildings.ts';
import { lathe, sheet } from './fairground.ts';
import { Part, between, pick } from './part.ts';
import type { Detail, Placing } from './part.ts';
import { sculpt } from './sculpt.ts';
import type { Form } from './sculpt.ts';

/** Short ways to add the plain shapes that scenery is made of. */

export type Point = readonly [number, number, number];
export type Flat = readonly [number, number];
type Colour = NonNullable<Placing['colour']>;

const round = (size: number, detail: Detail, most = 30): number =>
  Math.max(
    pick(detail, 5, 4, 4),
    Math.round(Math.min(most, 5 + Math.sqrt(size) * 24) * pick(detail, 1, 0.6, 0.34)),
  );

/**
 * Adds shapes to one part at one detail level. Anything smaller than `least` metres is left out,
 * so that far levels simplify themselves.
 */
export class Brush {
  readonly part: Part;
  readonly detail: Detail;
  readonly least: number;

  constructor(detail: Detail, part = new Part(), least = pick(detail, 0, 0.06, 0.5)) {
    this.part = part;
    this.detail = detail;
    this.least = least;
  }

  /** True where small things are worth drawing. */
  get isNear(): boolean {
    return this.detail < 2;
  }

  #add(material: MaterialName, size: number, make: () => BufferGeometry, placing: Placing): this {
    if (size >= this.least) this.part.add(material, make(), placing);
    return this;
  }

  ball(material: MaterialName, at: Point, size: number | Point, colour: Colour, turn?: Point) {
    const most = typeof size === 'number' ? size : Math.max(...size);
    const sides = round(most, this.detail);
    return this.#add(
      material,
      most * 2,
      () => new SphereGeometry(1, sides, Math.max(3, Math.ceil(sides * 0.62))),
      { at, size, colour, ...(turn && { turn }) },
    );
  }

  /** The top half of a ball, flat side down. */
  dome(material: MaterialName, at: Point, size: number | Point, colour: Colour, turn?: Point) {
    const most = typeof size === 'number' ? size : Math.max(...size);
    const sides = round(most, this.detail, 44);
    const rows = Math.max(3, Math.ceil(sides * 0.3));
    return this.#add(
      material,
      most * 2,
      () => new SphereGeometry(1, sides, rows, 0, Math.PI * 2, 0, Math.PI / 2),
      { at, size, colour, ...(turn && { turn }) },
    );
  }

  /** An upright drum or cone: radius at the top, radius at the bottom, and height. */
  can(
    material: MaterialName,
    at: Point,
    [top, bottom, high]: Point,
    colour: Colour,
    turn?: Point,
    sides = round(Math.max(top, bottom), this.detail, 40),
  ) {
    return this.#add(
      material,
      Math.max(top * 2, bottom * 2, high),
      () => new CylinderGeometry(top, bottom, high, sides),
      { at, colour, ...(turn && { turn }) },
    );
  }

  cone(material: MaterialName, at: Point, [radius, high]: Flat, colour: Colour, turn?: Point) {
    return this.#add(
      material,
      Math.max(radius * 2, high),
      () => new ConeGeometry(radius, high, round(radius, this.detail)),
      { at, colour, ...(turn && { turn }) },
    );
  }

  /** A box with softened edges. */
  box(
    material: MaterialName,
    at: Point,
    size: Point,
    colour: Colour,
    turn?: Point,
    vary = 0,
    edge = Math.min(0.05, Math.min(...size) * 0.3),
  ) {
    // Nobody sees the edges of a small or thin box.
    const isPlain = Math.min(...size) < 0.07 || Math.max(...size) < 0.3;
    const make = () => (isPlain ? new BoxGeometry(...size) : soft(size, edge, this.detail));
    return this.#add(material, Math.max(...size), make, {
      at,
      colour,
      vary,
      ...(turn && { turn }),
    });
  }

  hoop(
    material: MaterialName,
    at: Point,
    [radius, thick]: Flat,
    colour: Colour,
    turn?: Point,
    arc = Math.PI * 2,
  ) {
    const sides = Math.round(round(radius, this.detail, 44) * 1.3);
    return this.#add(
      material,
      radius * 2,
      () => new TorusGeometry(radius, thick, pick(this.detail, 8, 5, 3), sides, arc),
      { at, colour, ...(turn && { turn }) },
    );
  }

  /** The shape of a hoop, for adding many of them with other settings. */
  ringOf(radius: number, thick: number, sides: number): BufferGeometry {
    return new TorusGeometry(radius, thick, pick(this.detail, 5, 4, 3), sides);
  }

  /** The shape of a small cone, for teeth, spines and thorns. */
  spike(radius: number, high: number): BufferGeometry {
    return new ConeGeometry(radius, high, pick(this.detail, 6, 4, 3));
  }

  /** A flat shape with no thickness, for painted scenery that is seen from one side. */
  flat(shape: Shape): BufferGeometry {
    return new ShapeGeometry(shape, pick(this.detail, 4, 2, 1));
  }

  /** The shape of a small cut stone. */
  gem(size: number): BufferGeometry {
    return new OctahedronGeometry(size);
  }

  /** A ball with exactly as many sides and rows as asked, for things there are hundreds of. */
  gemBall(size: number, sides: number, rows: number): BufferGeometry {
    return new SphereGeometry(size, sides, rows);
  }

  /** An upright drum with exactly as many sides as asked. */
  gemCan(top: number, bottom: number, high: number, sides: number): BufferGeometry {
    return new CylinderGeometry(top, bottom, high, sides);
  }

  /** A cone with exactly as many sides as asked. */
  gemCone(radius: number, high: number, sides: number): BufferGeometry {
    return new ConeGeometry(radius, high, sides);
  }

  /** A ramp that stands on y = 0, high at the back and down to nothing at +Z. */
  wedge([wide, high, deep]: Point): BufferGeometry {
    const [x, z] = [wide / 2, deep / 2];
    const side = new Shape().moveTo(-z, 0).lineTo(z, 0).lineTo(-z, high).closePath() as Shape;
    return cutout(side, wide, 2)
      .rotateY(-Math.PI / 2)
      .translate(x, 0, 0);
  }

  /** A turned shape, as on a lathe. */
  turned(
    material: MaterialName,
    at: Point,
    points: readonly Flat[],
    colour: Colour,
    turn?: Point,
    size: number | Point = 1,
  ) {
    const wide = Math.max(...points.map(([radius]) => radius));
    return this.#add(material, wide * 2, () => lathe(points, round(wide, this.detail, 44)), {
      at,
      colour,
      size,
      ...(turn && { turn }),
    });
  }

  rod(material: MaterialName, from: Point, to: Point, radius: number, colour: string) {
    const long = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    const isDrawn = this.detail === 2 ? long > 0.9 && radius > 0.03 : long > this.least;
    if (!isDrawn) return this;
    const { length, ...placing } = between(from, to);
    const sides = Math.max(pick(this.detail, 5, 4, 3), round(radius, this.detail, 20) - 3);
    return this.#add(material, length, () => new CylinderGeometry(radius, radius, length, sides), {
      ...placing,
      colour,
    });
  }

  hose(
    material: MaterialName,
    points: readonly Point[],
    radius: number,
    colour: Colour,
    closed = false,
  ) {
    const long = points.length > 1 ? 1 : 0;
    if (this.detail === 2 && radius < 0.06) return this;
    const curve = () =>
      new CatmullRomCurve3(
        points.map((point) => new Vector3(...point)),
        closed,
      );
    const along = Math.max(2, points.length * pick(this.detail, 3, 2, 1));
    const sides = Math.max(pick(this.detail, 5, 4, 3), round(radius, this.detail, 16) - 3);
    return this.#add(
      material,
      long,
      () => new TubeGeometry(curve(), along, radius, sides, closed),
      { colour },
    );
  }

  /** A very small ball, made of as little as it can be. For anything there are dozens of. */
  bead(material: MaterialName, at: Point, radius: number, colour: Colour) {
    if (!this.isNear) return this;
    const [sides, rows] = [pick(this.detail, 7, 5, 4), pick(this.detail, 5, 3, 3)];
    return this.#add(material, radius * 2, () => new SphereGeometry(radius, sides, rows), {
      at,
      colour,
    });
  }

  /** A thin hose with few sides, for twigs, stalks and wires. */
  twig(material: MaterialName, points: readonly Point[], radius: number, colour: Colour) {
    if (!this.isNear) return this;
    const curve = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
    const along = Math.max(2, Math.round((points.length - 1) * pick(this.detail, 2.5, 1.5, 1)));
    this.part.add(
      material,
      new TubeGeometry(curve, along, radius, pick(this.detail, 5, 3, 3), false),
      { colour },
    );
    return this;
  }

  /** A flat shape with some thickness, facing +Z. */
  cut(
    material: MaterialName,
    shape: Shape,
    thick: number,
    at: Point,
    colour: Colour,
    turn?: Point,
    size: number | Point = 1,
  ) {
    if (this.detail === 2 && this.least > 0.3 && thick < 0.06) return this;
    this.part.add(material, cutout(shape, thick, this.detail), {
      at,
      colour,
      size,
      ...(turn && { turn }),
    });
    return this;
  }

  /** A curved surface, with fewer pieces at each simpler level. */
  skin(
    material: MaterialName,
    [across, along]: Flat,
    at: (u: number, v: number) => Point,
    colour: Colour,
    flip = false,
  ) {
    const share = pick(this.detail, 1, 0.55, 0.25);
    const pieces = (count: number) => Math.max(count > 3 ? 3 : 1, Math.round(count * share));
    this.part.add(material, sheet(pieces(across), pieces(along), at, flip), { colour });
    return this;
  }

  /** A sculpted shape. `cell` is the size of its finest detail. */
  form(
    material: MaterialName,
    form: Form,
    low: Point,
    high: Point,
    cell: number,
    colour: string | ((x: number, y: number, z: number) => string),
    placing: Placing = {},
  ) {
    const paint = typeof colour === 'string' ? () => colour : colour;
    this.part.add(
      material,
      sculpt(form, low, high, cell * pick(this.detail, 1, 1.7, 3.6), paint),
      placing,
    );
    return this;
  }

  /** Adds a finished shape, turned about the upright. */
  put(other: Part | Brush, at: Point, yaw = 0, size: number | Point = 1) {
    this.part.join(other instanceof Brush ? other.part : other, { at, turn: [0, yaw, 0], size });
    return this;
  }

  /** A new brush for something that is made round its own middle. */
  fresh(): Brush {
    return new Brush(this.detail, new Part(), this.least);
  }

  /** Paints on a fresh brush, and gives back the finished part. */
  make(paint: (brush: Brush) => void): Part {
    const brush = this.fresh();
    paint(brush);
    return brush.part;
  }
}

export const HALF = Math.PI / 2;
export const TAU = Math.PI * 2;

/** Places spread evenly round a circle, as seen from above. The first is at +Z. */
export const circle = (count: number, radius: number, y = 0, from = 0): Point[] =>
  Array.from({ length: count }, (_, index) => {
    const angle = from + (index / count) * TAU;
    return [Math.sin(angle) * radius, y, Math.cos(angle) * radius];
  });

/** A curve through some points, as an outline with `steps` straight edges to each point. */
export function curved(points: readonly Flat[], steps: number): Shape {
  const line = new CatmullRomCurve3(
    points.map(([x, y]) => new Vector3(x, y, 0)),
    true,
  );
  return new Shape(
    upTo(points.length * steps).map((step) => {
      const { x, y } = line.getPoint(step / (points.length * steps));
      return new Vector2(x, y);
    }),
  );
}

/** An outline with straight edges. */
export const outline = (points: readonly Flat[]): Shape =>
  new Shape(points.map(([x, y]) => new Vector2(x, y)));

/** A list of numbers from 0 up to, but not including, `count`. */
export const upTo = (count: number): number[] => Array.from({ length: count }, (_, index) => index);
