import { Color, DoubleSide, FrontSide, MeshPhysicalMaterial, MeshStandardMaterial } from 'three';
import type {
  Material,
  MeshStandardMaterialParameters,
  WebGLProgramParametersWithUniforms,
} from 'three';
import { MATERIAL_NAMES } from '../material-names.ts';
import type { MaterialName } from '../material-names.ts';
import { addReflections } from '../mirrors.ts';
import { addLampLight } from '../night.ts';
import { RIPPLE_FUNCTION, ripples } from '../water.ts';

/**
 * How every surface in the game looks. Models only name a surface and give it a colour, so a
 * change here changes every Ride at once. docs/guides/models-and-materials.md explains the set.
 */
interface Surface {
  readonly look: MeshStandardMaterialParameters;
  /** A clear, shiny layer on top, like varnish. Only used close up. */
  readonly varnish?: number;
  /** Fine variation, worked out in the shader so that it needs no texture files. */
  readonly grain?: 'wood' | 'speckle' | 'weave' | 'leaf';
  readonly grainStrength?: number;
  /** Moves like water. */
  readonly flows?: boolean;
  /** Shines in the colour that it is painted, instead of in the colour of a light bulb. */
  readonly ownLight?: boolean;
}

const SURFACES: Readonly<Record<MaterialName, Surface>> = {
  gloss: {
    look: { roughness: 0.42, metalness: 0 },
    varnish: 0.7,
    grain: 'speckle',
    grainStrength: 0.03,
  },
  matte: { look: { roughness: 0.86, metalness: 0 }, grain: 'speckle', grainStrength: 0.09 },
  wood: { look: { roughness: 0.74, metalness: 0 }, grain: 'wood', grainStrength: 0.22 },
  metal: { look: { roughness: 0.42, metalness: 0.55 } },
  gold: { look: { roughness: 0.3, metalness: 0.7 } },
  cloth: {
    look: { roughness: 0.92, metalness: 0, side: DoubleSide },
    grain: 'weave',
    grainStrength: 0.06,
  },
  skin: { look: { roughness: 0.62, metalness: 0 } },
  leaf: { look: { roughness: 0.88, metalness: 0 }, grain: 'leaf', grainStrength: 0.3 },
  bulb: {
    look: { roughness: 0.3, metalness: 0, emissive: new Color('#ffca6b'), emissiveIntensity: 0.75 },
  },
  glass: { look: { roughness: 0.06, metalness: 0.75 } },
  water: { look: { roughness: 0.14, metalness: 0.12 }, flows: true },
  glow: { look: { roughness: 0.45, metalness: 0 }, ownLight: true },
  mirror: { look: { roughness: 0.03, metalness: 1 } },
};

const GRAIN: Readonly<Record<NonNullable<Surface['grain']>, string>> = {
  // Long streaks along whichever way the surface runs furthest, with finer lines across them.
  wood: /* glsl */ `
    vec3 g = vLocal * vec3(9.0, 9.0, 9.0);
    vec3 n = abs(normalize(vLocalNormal));
    vec2 q = n.y > n.x && n.y > n.z ? g.xz : (n.x > n.z ? g.zy : g.xy);
    // A single stretched timber has its grain along its length instead.
    float longest = max(vSize.x, max(vSize.y, vSize.z));
    if (longest > 3.0 * min(vSize.x, min(vSize.y, vSize.z))) {
      q = longest == vSize.x ? vec2(g.x, g.y + g.z) : longest == vSize.y ? vec2(g.y, g.x + g.z) : vec2(g.z, g.x + g.y);
    }
    float rings = noise2(vec2(q.x * 0.35, q.y * 4.0)) * 0.6 + noise2(vec2(q.x * 0.9, q.y * 13.0)) * 0.4;
    grain = rings * 2.0 - 1.0;`,
  speckle: /* glsl */ `
    grain = noise3(vLocal * 7.0) + noise3(vLocal * 31.0) - 1.0;`,
  weave: /* glsl */ `
    grain = noise3(vLocal * 5.0) * 1.4 + noise3(vLocal * 60.0) * 0.6 - 1.0;`,
  leaf: /* glsl */ `
    grain = noise3(vLocal * 6.0) * 1.2 + noise3(vLocal * 19.0) * 0.8 - 1.0;`,
};

const NOISE = /* glsl */ `
  float hash3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise3(vec3 x) {
    vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float noise2(vec2 x) { return noise3(vec3(x, 1.7)); }`;

/** Tiny offsets keep the pattern from shimmering once it is finer than a pixel. */
const FADE_WITH_DISTANCE = /* glsl */ `
    float pixel = length(fwidth(vLocal));
    grain *= 1.0 - smoothstep(0.02, 0.12, pixel);`;

/** Adds grain, and the soft change between detail levels, to a standard material. */
function extend(shader: WebGLProgramParametersWithUniforms, surface: Surface): void {
  shader.vertexShader = shader.vertexShader
    .replace(
      '#include <common>',
      `#include <common>
      attribute float instanceFade;
      varying float vFade;
      varying vec3 vLocal;
      varying vec3 vLocalNormal;
      varying vec3 vSize;`,
    )
    .replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vFade = instanceFade;
      vSize = vec3(1.0);
      #ifdef USE_INSTANCING
        vSize = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
      #endif
      vLocal = position * vSize;
      vLocalNormal = normal;`,
    );
  const grain = surface.grain
    ? `{ float grain = 0.0; ${GRAIN[surface.grain]} ${FADE_WITH_DISTANCE}
        diffuseColor.rgb *= 1.0 + grain * ${(surface.grainStrength ?? 0.1).toFixed(3)}; }`
    : '';
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <common>',
      `#include <common>
      varying float vFade;
      varying vec3 vLocal;
      varying vec3 vLocalNormal;
      varying vec3 vSize;
      ${NOISE}
      ${FADE_FUNCTION}`,
    )
    .replace('#include <color_fragment>', `applyFade(vFade);\n#include <color_fragment>\n${grain}`);
  addLampLight(shader, PARK_PLACE, '(0.7 + 0.3 * abs(normalize(vLocalNormal).y))');
  if (surface === SURFACES.leaf) addSeasons(shader);
  if (surface.flows) addFlow(shader);
  if (surface === SURFACES.mirror) addReflections(shader);
  if (surface.ownLight) {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `totalEmissiveRadiance += diffuseColor.rgb * (${GLOW_BY_DAY} + uDark * ${GLOW_IN_THE_DARK});\n#include <emissivemap_fragment>`,
    );
  }
  if (surface.look.emissive === undefined) return;
  // Bulbs burn brighter as it gets dark.
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <emissivemap_fragment>',
    `totalEmissiveRadiance *= (0.8 + uDark * ${BULB_AT_NIGHT.toFixed(1)});\n#include <emissivemap_fragment>`,
  );
}

/** Leaves turn red and gold at Halloween, and carry snow at Christmas. */
function addSeasons(shader: WebGLProgramParametersWithUniforms): void {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <color_fragment>',
    /* glsl */ `#include <color_fragment>
    if (uAutumn > 0.0) {
      // Trees turn at different times, and not every leaf does. Petals keep their own colours.
      float green = clamp((diffuseColor.g - max(diffuseColor.r, diffuseColor.b)) * 9.0, 0.0, 1.0);
      float patch3 = noise3(vPark * 0.09) * 0.7 + noise3(vLocal * 1.6) * 0.5;
      vec3 turned = mix(vec3(0.62, 0.13, 0.03), vec3(0.8, 0.42, 0.05), smoothstep(0.3, 0.85, patch3));
      float bright = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)) * 4.2;
      diffuseColor.rgb = mix(diffuseColor.rgb, turned * bright, uAutumn * green * 0.85);
    }
    if (uSnow > 0.0) {
      float lies = smoothstep(0.25, 0.75, normalize(vLocalNormal).y + (noise3(vPark * 2.2) - 0.5) * 0.5);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.91, 0.96), lies * uSnow * 0.88);
    }`,
  );
}

/** Ripples on level water, and streaks that run down wherever it falls. */
function addFlow(shader: WebGLProgramParametersWithUniforms): void {
  Object.assign(shader.uniforms, ripples);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>\n${RIPPLE_FUNCTION}`)
    .replace(
      '#include <color_fragment>',
      /* glsl */ `#include <color_fragment>
      {
        vec3 n = normalize(vLocalNormal);
        float falls = smoothstep(0.012, 0.2, 1.0 - n.y);
        // Straight down the slope, and across it. Any way will do where the water is level.
        vec3 across = normalize(cross(n, vec3(0.0, 1.0, 0.0)) + vec3(1e-4, 0.0, 0.0));
        vec3 down = cross(n, across);
        vec2 run = vec2(dot(vLocal, across), dot(vLocal, down));
        float streaks = noise2(vec2(run.x * 5.0, run.y * 0.9 - uTime * 3.2)) * 0.6
          + noise2(vec2(run.x * 13.0, run.y * 2.1 - uTime * 4.6)) * 0.4;
        float lines = smoothstep(0.42, 0.72, streaks) * falls * 0.85;
        // Level water has soft light and dark patches.
        float patches = noise2(vLocal.xz * 0.8 + vec2(uTime * 0.12, uTime * 0.05)) - 0.5;
        diffuseColor.rgb *= 1.0 + patches * 0.3 * (1.0 - falls);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.98, 1.0), lines);
      }`,
    )
    .replace(
      '#include <normal_fragment_maps>',
      /* glsl */ `#include <normal_fragment_maps>
      vec2 slope = rippleAt(vLocal.xz * 1.6, 0.07 + uWet * 0.05);
      normal = normalize(normal + (viewMatrix * vec4(slope.x, 0.0, slope.y, 0.0)).xyz);`,
    );
}

const BULB_AT_NIGHT = 3.2;
const GLOW_BY_DAY = 0.4;
const GLOW_IN_THE_DARK = 1.2;
/** Where a vertex is in the park, for one of many copies or for a shape on its own. */
const PARK_PLACE = /* glsl */ `
  #ifdef USE_INSTANCING
    modelMatrix * instanceMatrix * vec4(transformed, 1.0)
  #else
    modelMatrix * vec4(transformed, 1.0)
  #endif
`;

/**
 * Two levels share the pixels between them while one takes over from the other, in a fine pattern.
 * From 0 to 1 is a level arriving. From 0 to -1 is the level that it replaces.
 */
export const FADE_FUNCTION = /* glsl */ `
  void applyFade(float fade) {
    if (fade >= 1.0) return;
    float pattern = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    if (fade >= 0.0 ? pattern >= fade : pattern < -fade) discard;
  }`;

function create(name: MaterialName, near: boolean): Material {
  const surface = SURFACES[name];
  const options = { ...surface.look, vertexColors: true, side: surface.look.side ?? FrontSide };
  const material =
    near && surface.varnish !== undefined
      ? new MeshPhysicalMaterial({
          ...options,
          clearcoat: surface.varnish,
          clearcoatRoughness: 0.18,
        })
      : new MeshStandardMaterial(options);
  material.name = name;
  material.onBeforeCompile = (shader) => extend(shader, surface);
  material.customProgramCacheKey = () => `twistopia-${name}-${near ? 'near' : 'far'}`;
  return material;
}

const made = new Map<string, Material>();
/** Everything with the same surface shares one material, so the browser has less to switch. */
export function materialFor(name: string, near: boolean): Material {
  const known = (MATERIAL_NAMES as readonly string[]).includes(name)
    ? (name as MaterialName)
    : 'matte';
  const key = `${known} ${near}`;
  let material = made.get(key);
  if (!material) {
    material = create(known, near);
    made.set(key, material);
  }
  return material;
}
