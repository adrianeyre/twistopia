import {
  BufferGeometry,
  Float32BufferAttribute,
  LineSegments,
  ShaderMaterial,
  Vector3,
} from 'three';
import { quality } from '../quality.ts';

const DROPS = 2600;
/** Metres per second. */
const FALL = 17;

/**
 * Rain in a box round the camera. The drops stay where they are in the park as the camera moves, so
 * that walking through rain looks right.
 */
export class Rain extends LineSegments<BufferGeometry, ShaderMaterial> {
  constructor() {
    const geometry = new BufferGeometry();
    const places: number[] = [];
    const ends: number[] = [];
    // A fixed sequence is enough, as nobody can tell one shower from another.
    let seed = 11;
    const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let drop = 0; drop < DROPS; drop++) {
      const place = [chance(), chance(), chance()] as const;
      places.push(...place, ...place);
      ends.push(0, 1);
    }
    geometry.setAttribute('position', new Float32BufferAttribute(places, 3));
    geometry.setAttribute('end', new Float32BufferAttribute(ends, 1));
    super(
      geometry,
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uAmount: { value: 0 },
          uSize: { value: 24 },
          uCentre: { value: new Vector3() },
          uLight: { value: 1 },
        },
        vertexShader: /* glsl */ `
          attribute float end;
          uniform float uTime;
          uniform float uSize;
          uniform vec3 uCentre;
          varying float vShare;
          void main() {
            vec3 drop = position * uSize;
            drop.y -= uTime * ${FALL.toFixed(1)} * (0.85 + position.x * 0.3) * max(1.0, uSize / 60.0);
            drop.x -= drop.y * 0.06;
            vec3 place = uCentre + mod(drop - uCentre, uSize) - uSize * 0.5;
            place.y += end * uSize * 0.028;
            place.x -= end * uSize * 0.0017;
            vShare = 1.0 - end * 0.8;
            gl_Position = projectionMatrix * viewMatrix * vec4(place, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          uniform float uAmount;
          uniform float uLight;
          varying float vShare;
          void main() {
            gl_FragColor = vec4(vec3(0.72, 0.8, 0.88) * uLight, 0.42 * vShare * uAmount);
          }`,
      }),
    );
    this.frustumCulled = false;
    this.visible = false;
    this.renderOrder = 4;
  }

  /** `size` is how wide the box is, in metres. `amount` goes from 0 to 1. */
  update(centre: Vector3, size: number, amount: number, darkness: number, seconds: number): void {
    this.visible = amount > 0.01;
    this.geometry.setDrawRange(0, Math.round(DROPS * quality.plan.rain) * 2);
    if (!this.visible) return;
    const { uTime, uAmount, uSize, uCentre, uLight } = this.material.uniforms as Record<
      'uTime' | 'uAmount' | 'uSize' | 'uCentre' | 'uLight',
      { value: unknown }
    >;
    uTime.value = ((uTime.value as number) + seconds) % 3600;
    uAmount.value = amount;
    uSize.value = size;
    uLight.value = 1 - darkness * 0.6;
    (uCentre.value as Vector3).copy(centre);
  }

  free(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}
