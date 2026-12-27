import { BufferGeometry, Float32BufferAttribute, Points, ShaderMaterial, Vector3 } from 'three';
import { quality } from '../quality.ts';

const FLAKES = 2200;
/** Metres per second. */
const FALL = 1.5;

/** Snow in a box round the camera, which stays in its place in the park as the camera moves. */
export class Snowfall extends Points<BufferGeometry, ShaderMaterial> {
  constructor() {
    const geometry = new BufferGeometry();
    const places: number[] = [];
    let seed = 23;
    const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let flake = 0; flake < FLAKES; flake++) places.push(chance(), chance(), chance());
    geometry.setAttribute('position', new Float32BufferAttribute(places, 3));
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
          uPixels: { value: 1 },
        },
        vertexShader: /* glsl */ `
          uniform float uTime;
          uniform float uSize;
          uniform float uPixels;
          uniform vec3 uCentre;
          varying float vNear;
          void main() {
            vec3 flake = position * uSize;
            flake.y -= uTime * ${FALL.toFixed(1)} * (0.7 + position.x * 0.6) * max(1.0, uSize / 40.0);
            flake.x += sin(uTime * 0.7 + position.z * 40.0) * 0.4;
            flake.z += cos(uTime * 0.6 + position.x * 40.0) * 0.4;
            vec3 place = uCentre + mod(flake - uCentre, uSize) - uSize * 0.5;
            vec4 seen = viewMatrix * vec4(place, 1.0);
            // Flakes against the lens would be big white blots.
            vNear = smoothstep(0.6, 2.2, -seen.z);
            gl_PointSize = clamp(uPixels * (0.035 + position.y * 0.03) * max(1.0, uSize / 40.0) / max(0.1, -seen.z), 1.0, 14.0);
            gl_Position = projectionMatrix * seen;
          }`,
        fragmentShader: /* glsl */ `
          uniform float uAmount;
          uniform float uLight;
          varying float vNear;
          void main() {
            float soft = 1.0 - smoothstep(0.2, 0.5, length(gl_PointCoord - 0.5));
            gl_FragColor = vec4(vec3(0.95, 0.97, 1.0) * uLight, soft * 0.85 * uAmount * vNear);
          }`,
      }),
    );
    this.frustumCulled = false;
    this.visible = false;
    this.renderOrder = 4;
  }

  /** `size` is how wide the box is, in metres. `amount` goes from 0 to 1. */
  update(
    centre: Vector3,
    size: number,
    amount: number,
    darkness: number,
    seconds: number,
    screenHeight: number,
  ): void {
    this.visible = amount > 0.01;
    if (!this.visible) return;
    this.geometry.setDrawRange(0, Math.round(FLAKES * quality.plan.rain * (0.45 + amount * 0.55)));
    const uniforms = this.material.uniforms as Record<string, { value: unknown }>;
    const set = (name: string, value: unknown) => {
      const uniform = uniforms[name];
      if (uniform) uniform.value = value;
    };
    set('uTime', ((uniforms['uTime']?.value as number) + seconds) % 3600);
    set('uAmount', Math.min(1, amount * 1.4));
    set('uSize', size);
    set('uLight', 1 - darkness * 0.45);
    set('uPixels', screenHeight * 0.9);
    (uniforms['uCentre']?.value as Vector3).copy(centre);
  }

  free(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}
