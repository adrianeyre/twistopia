import { BufferGeometry, Color, Float32BufferAttribute, Mesh, SphereGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Vector } from '../../simulation/vector.ts';
import type { MaterialName } from '../material-names.ts';
import { materialFor } from '../models/materials.ts';

export { beside } from './shapes.ts';

/** The colours that every way round the park shares. */
export const [STEEL, IRON, CONCRETE, WARM] = ['#aab2ba', '#3a3f45', '#d8d2c4', '#fff3d6'] as const;
const paint = new Color();

/** Collects shapes that share a material, then draws them as one. */
export class Castings {
  readonly #shapes = new Map<MaterialName, BufferGeometry[]>();

  add(material: MaterialName, shape: BufferGeometry, colour: string): void {
    const geometry = shape.index ? shape.toNonIndexed() : shape;
    geometry.deleteAttribute('uv');
    const { count } = geometry.getAttribute('position');
    paint.set(colour);
    const colours = new Float32Array(count * 3);
    for (let index = 0; index < count; index++) paint.toArray(colours, index * 3);
    geometry.setAttribute('color', new Float32BufferAttribute(colours, 3));
    geometry.setAttribute(
      'instanceFade',
      new Float32BufferAttribute(new Float32Array(count).fill(1), 1),
    );
    const list = this.#shapes.get(material);
    if (list) list.push(geometry);
    else this.#shapes.set(material, [geometry]);
  }

  build(): Mesh[] {
    return [...this.#shapes].map(([material, shapes]) => {
      const mesh = new Mesh(mergeGeometries(shapes), materialFor(material, false));
      for (const shape of shapes) shape.dispose();
      return mesh;
    });
  }
}

/** A bead, such as a lamp, at one place. */
export const bead = ({ x, y, z }: Vector, radius: number) =>
  new SphereGeometry(radius, 8, 6).translate(x, y, z);
