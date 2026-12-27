import {
  BackSide,
  Color,
  Mesh,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from 'three';
import type { WebGLRenderer, WebGLRenderTarget } from 'three';

/** The colour of the sky low down, which distant things fade into. */
export const HORIZON = '#cfe4f2';
/** Where the sun is when nobody has asked for a time of day. */
export const SUN = new Vector3(0.48, 0.74, 0.55).normalize();

const uniforms = () => ({
  sun: { value: SUN.clone() },
  /** How bright the disc of the sun or moon is. */
  bright: { value: 1 },
  ground: { value: 1 },
  dark: { value: 0 },
  overcast: { value: 0 },
  /** How far the sky has turned for Halloween. */
  spooky: { value: 0 },
  /** How much of the glow of sunrise or sunset there is. */
  dusk: { value: 0 },
});

const SKY_SHADER = {
  side: BackSide,
  depthWrite: false,
  fog: false,
  uniforms: uniforms(),
  vertexShader: /* glsl */ `
    varying vec3 vWay;
    void main() {
      vWay = normalize(position);
      vec4 place = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.0);
      gl_Position = place.xyww;
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 sun;
    uniform float bright;
    uniform float ground;
    uniform float dark;
    uniform float overcast;
    uniform float dusk;
    uniform float spooky;
    varying vec3 vWay;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
    }
    void main() {
      vec3 way = normalize(vWay);
      vec3 low = mix(vec3(0.62, 0.78, 0.89), vec3(0.030, 0.045, 0.095), dark);
      vec3 high = mix(vec3(0.13, 0.36, 0.71), vec3(0.006, 0.011, 0.035), dark);
      vec3 grey = mix(vec3(0.60, 0.65, 0.69), vec3(0.030, 0.036, 0.055), dark);
      low = mix(low, grey, overcast * 0.85);
      high = mix(high, grey * 0.72, overcast * 0.85);
      // A bruised, orange evening that seems to last all day, and a violet night.
      low = mix(low, mix(vec3(0.86, 0.50, 0.26), vec3(0.105, 0.045, 0.14), dark), spooky * 0.8);
      high = mix(high, mix(vec3(0.27, 0.20, 0.42), vec3(0.026, 0.010, 0.055), dark), spooky * 0.75);
      float up = pow(clamp(way.y, 0.0, 1.0), 0.55);
      vec3 colour = mix(low, high, up);
      float glow = max(dot(way, sun), 0.0);
      float clear = 1.0 - overcast * 0.92;
      // Sunrise and sunset colour the sky low down, and most of all round the sun.
      vec3 ember = mix(vec3(1.0, 0.42, 0.16), vec3(0.75, 0.35, 0.5), up);
      colour = mix(colour, ember, dusk * clear * (0.25 + 0.6 * pow(glow, 3.0)) * (1.0 - up * 0.85));
      vec3 disc = mix(vec3(1.0, 0.86, 0.62), vec3(0.72, 0.82, 1.0), dark);
      float width = mix(900.0, 2600.0, dark);
      colour += disc * clear * bright
        * (pow(glow, 8.0) * mix(0.16, 0.02, dark) + pow(glow, width) * mix(9.0, 1.6, dark));
      if (way.y > 0.02) {
        // Stars stay still, and keep the same brightness, so that they never twinkle quickly.
        vec2 field = way.xz / (way.y + 0.35) * 70.0;
        vec2 cell = floor(field);
        float star = hash(cell);
        float near = length(fract(field) - 0.5 - (vec2(hash(cell + 7.0), hash(cell + 13.0)) - 0.5) * 0.6);
        colour += vec3(0.8, 0.88, 1.0) * step(0.965, star) * smoothstep(0.16, 0.02, near)
          * dark * dark * clear * smoothstep(0.02, 0.3, way.y) * 0.7;
        vec2 p = way.xz / (way.y + 0.12) * 1.4;
        float cloud = noise(p) * 0.5 + noise(p * 2.1 + 4.0) * 0.28 + noise(p * 4.3 + 9.0) * 0.15 + noise(p * 9.0) * 0.07;
        cloud = smoothstep(0.52 - overcast * 0.42, 0.82 - overcast * 0.2, cloud) * smoothstep(0.02, 0.22, way.y);
        vec3 white = mix(vec3(1.0, 0.99, 0.97), vec3(0.62, 0.66, 0.70), overcast);
        white = mix(white, vec3(1.0, 0.62, 0.42), dusk * clear * 0.7);
        colour = mix(colour, mix(white, vec3(0.035, 0.045, 0.075), dark), cloud * 0.8);
      }
      if (way.y < 0.0) colour = mix(colour, vec3(0.2, 0.27, 0.12) * (1.0 - dark * 0.9), smoothstep(0.0, -0.12, way.y) * ground);
      gl_FragColor = vec4(colour, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

/** Grass colours the reflections, but where the ground ends the Player should see only haze. */
export const SKY_SEEN = { ...SKY_SHADER, uniforms: { ...uniforms(), ground: { value: 0 } } };

export const LIGHT = {
  sun: new Color('#ffefd2'),
  lowSun: new Color('#ffab63'),
  moon: new Color('#9db8ff'),
  sky: new Color('#dcecff'),
  nightSky: new Color('#8ea6e8'),
  grass: new Color('#8d9468'),
  nightGrass: new Color('#3c4560'),
  lamplight: new Color('#fff1e0'),
  haze: new Color(HORIZON),
  greyHaze: new Color('#b9c2c9'),
  duskHaze: new Color('#dba987'),
  nightHaze: new Color('#1b2440'),
  spookyHaze: new Color('#d99a6c'),
  snowGlow: new Color('#dfe8f4'),
} as const;

/** The light that the sky gives to everything, and that shiny things reflect. */
export function skyReflections(gl: WebGLRenderer): WebGLRenderTarget {
  const sky = new Scene();
  const material = new ShaderMaterial(SKY_SHADER);
  material.toneMapped = false;
  const ball = new Mesh(new SphereGeometry(10, 48, 24), material);
  sky.add(ball);
  const generator = new PMREMGenerator(gl);
  const map = generator.fromScene(sky, 0.02);
  generator.dispose();
  ball.geometry.dispose();
  material.dispose();
  return map;
}
