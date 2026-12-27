import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Points,
  ShaderMaterial,
  Vector3,
} from 'three';
import type { Vector } from '../../simulation/vector.ts';
import { conditions } from '../conditions.ts';
import { quality } from '../quality.ts';
import { CLIMB, FireworkPlan, MOST_AT_ONCE, brightnessAt, chanceOf } from './firework-plan.ts';

/** Sparks in one firework, and in the tail of its rocket. */
const SPARKS = 190;
const TAIL = 18;
const EACH = SPARKS + TAIL;

export interface Battery {
  readonly position: Vector;
  readonly colours: readonly string[];
}

const slots = <T>(make: (slot: number) => T): T[] =>
  Array.from({ length: MOST_AT_ONCE }, (_, slot) => make(slot));

/** Everything in the sky over the park's Firework Batteries, drawn in one call. */
export class FireworksView extends Points<BufferGeometry, ShaderMaterial> {
  readonly #plan = new FireworkPlan();
  readonly #origins = slots(() => new Vector3());
  readonly #colours = slots(() => new Color());
  readonly #seconds = slots(() => new Color());
  /** Age, brightness, size, and 1 for one that does not move. */
  readonly #states = { ages: slots(() => -9), lights: slots(() => 0), sizes: slots(() => 0) };
  readonly #still = slots(() => 0);
  /** The newest one to have opened. */
  #newest = 0;
  readonly #homes = new Map<number, Battery>();

  constructor() {
    const geometry = new BufferGeometry();
    const [ways, kinds] = [[] as number[], [] as number[]];
    for (let slot = 0; slot < MOST_AT_ONCE; slot++) {
      for (let spark = 0; spark < EACH; spark++) {
        const isTail = spark >= SPARKS;
        const share = isTail ? (spark - SPARKS) / TAIL : (spark + 0.5) / SPARKS;
        // Spread evenly over a ball, so that it looks round from everywhere.
        const up = 1 - 2 * share;
        const out = Math.sqrt(1 - up * up);
        const turn = spark * 2.39996;
        if (isTail) ways.push(share, 0, 0);
        else ways.push(Math.cos(turn) * out, up, Math.sin(turn) * out);
        kinds.push(slot, isTail ? 1 : 0, chanceOf(spark, slot + 3));
      }
    }
    geometry.setAttribute('position', new Float32BufferAttribute(ways, 3));
    geometry.setAttribute('kind', new Float32BufferAttribute(kinds, 3));
    super(
      geometry,
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        vertexShader: /* glsl */ `
          attribute vec3 kind;
          uniform vec3 uOrigins[${MOST_AT_ONCE}];
          uniform vec3 uColours[${MOST_AT_ONCE}];
          uniform vec3 uSeconds[${MOST_AT_ONCE}];
          uniform float uAges[${MOST_AT_ONCE}];
          uniform float uLights[${MOST_AT_ONCE}];
          uniform float uSizes[${MOST_AT_ONCE}];
          uniform float uStill[${MOST_AT_ONCE}];
          uniform float uPixels;
          varying vec4 vColour;
          void main() {
            int slot = int(kind.x + 0.5);
            float age = uAges[slot];
            vec3 place = uOrigins[slot];
            float light = 0.0;
            float size = 0.5;
            if (kind.y > 0.5) {
              // A rocket climbs quickly, slows down, and leaves a short tail.
              float share = clamp(1.0 + age / ${CLIMB.toFixed(1)} - position.x * 0.12, 0.0, 1.0);
              float rise = 1.0 - (1.0 - share) * (1.0 - share);
              place.y *= rise;
              place.x += sin(kind.x * 7.0) * (1.0 - rise) * 3.0;
              light = age < 0.0 && uStill[slot] < 0.5 ? (1.0 - position.x) * 0.55 * smoothstep(0.0, 0.12, share) : 0.0;
              size = 0.6;
              vColour = vec4(1.0, 0.82, 0.55, light);
            } else {
              float seconds = max(age, 0.0);
              float open = mix(1.0 - exp(-2.4 * seconds), 0.85, uStill[slot]);
              float reach = uSizes[slot] * (0.72 + kind.z * 0.28);
              place += position * reach * open;
              place.y -= (1.0 - uStill[slot]) * seconds * seconds * 0.85;
              light = uLights[slot];
              size = 0.75 + kind.z * 0.5;
              // The outside is one colour and the middle another.
              vColour = vec4(kind.z > 0.62 ? uSeconds[slot] : uColours[slot], light);
            }
            vec4 seen = viewMatrix * vec4(place, 1.0);
            gl_PointSize = light > 0.001 ? clamp(uPixels * size / max(1.0, -seen.z), 2.5, 30.0) : 0.0;
            gl_Position = light > 0.001 ? projectionMatrix * seen : vec4(2.0, 2.0, 2.0, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          varying vec4 vColour;
          void main() {
            float soft = 1.0 - smoothstep(0.05, 0.5, length(gl_PointCoord - 0.5));
            gl_FragColor = vec4(vColour.rgb, soft * vColour.a * 0.9);
          }`,
      }),
    );
    this.material.uniforms = {
      uOrigins: { value: this.#origins },
      uColours: { value: this.#colours },
      uSeconds: { value: this.#seconds },
      uAges: { value: this.#states.ages },
      uLights: { value: this.#states.lights },
      uSizes: { value: this.#states.sizes },
      uStill: { value: this.#still },
      uPixels: { value: 600 },
    };
    this.frustumCulled = false;
    this.visible = false;
    this.renderOrder = 5;
  }

  /**
   * `batteries` is empty while there is no display. `seconds` are real ones, and 0 while the park is
   * paused, which holds the fireworks still in the sky.
   */
  update(
    batteries: readonly Battery[],
    seconds: number,
    isGentle: boolean,
    screenHeight: number,
  ): void {
    const flying = this.#plan.advance(seconds, batteries.length, isGentle);
    this.visible = flying.length > 0;
    this.#states.ages.fill(-9);
    this.#states.lights.fill(0);
    if (!this.visible) {
      this.#homes.clear();
      return;
    }
    const numbers = new Set(flying.map(({ number }) => number));
    for (const number of this.#homes.keys()) if (!numbers.has(number)) this.#homes.delete(number);
    for (const firework of flying) {
      const { number, battery, age } = firework;
      // It stays over the battery that sent it up, whatever is built or removed meanwhile.
      const home = this.#homes.get(number) ?? batteries[battery];
      if (!home) continue;
      this.#homes.set(number, home);
      const slot = number % MOST_AT_ONCE;
      const { position, colours } = home;
      const wander = (salt: number) => (chanceOf(number, salt) - 0.5) * 2;
      this.#origins[slot]?.set(
        position.x + wander(4) * 13,
        position.y + 30 + chanceOf(number, 5) * 16,
        position.z + wander(6) * 13,
      );
      const colourAt = (salt: number) =>
        colours[Math.floor(chanceOf(number, salt) * colours.length)] ?? '#ffffff';
      this.#colours[slot]?.set(colourAt(7));
      this.#seconds[slot]?.set(colourAt(8));
      this.#states.ages[slot] = age;
      this.#states.lights[slot] = brightnessAt(firework);
      if (age >= 0 && number > this.#newest) {
        this.#newest = number;
        conditions.bursts++;
      }
      this.#states.sizes[slot] = 11 + chanceOf(number, 9) * 8;
      this.#still[slot] = firework.isGentle ? 1 : 0;
    }
    const { uPixels } = this.material.uniforms;
    if (uPixels) uPixels.value = screenHeight * (quality.plan.sharpness < 1 ? 0.75 : 1);
  }

  free(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}
