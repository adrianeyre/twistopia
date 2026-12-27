import {
  HalfFloatType,
  LinearFilter,
  Matrix4,
  MirroredRepeatWrapping,
  OrthographicCamera,
  PerspectiveCamera,
  Plane,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
} from 'three';
import type {
  Object3D,
  Scene,
  Texture,
  WebGLProgramParametersWithUniforms,
  WebGLRenderer,
} from 'three';
import type { Model } from './models/library.ts';
import { quality } from './quality.ts';

/**
 * Mirrors inside a building. The few that fill most of the view are true reflections: the room is
 * drawn again for each, as seen from behind the glass. All the others work out which part of the
 * floor or the ceiling they would show, and look it up in a picture of each. That costs almost
 * nothing, and it carries on for ever, as a room full of mirrors seems to.
 *
 * Any flat shape made of the `mirror` material in a building's `inside` part is found by itself.
 */

/** How many flat planes of mirror are true reflections. Each one draws the room once more. */
export const TRUE_MIRRORS = 3;
/** A reflection has this share of the sharpness of the view. */
const SHARPNESS = 0.6;
const PLAN_PIXELS = 512;
/** Mirrors further away than this are never worth drawing the room for. */
const FURTHEST = 14;
/** A plane that is a true reflection already stays one until another is this much more important. */
const STICKINESS = 1.35;
/** Light has faded by about two thirds after being reflected over this many metres. */
const FADES_OVER = '11.0';
/** Height above the floor from which its picture is taken, below the height of anybody's hands. */
const PLAN_HEIGHT = 0.7;

export interface Panel {
  readonly normal: Vector3;
  readonly middle: Vector3;
  /** Half of its width, along the wall, and half of its height. */
  readonly across: Vector3;
  readonly up: number;
}

/** The building that the camera is in, as two corners. */
export interface Room {
  readonly from: { readonly x: number; readonly y: number; readonly z: number };
  readonly to: { readonly x: number; readonly y: number; readonly z: number };
}

const blank = () => new Vector4(0, 0, 0, 1e6);
const target = (width: number, height: number) =>
  new WebGLRenderTarget(width, height, {
    type: HalfFloatType,
    minFilter: LinearFilter,
    magFilter: LinearFilter,
  });

/** Shared by every material, as with the lamps in `night.ts`. */
const seen = {
  uRoom: { value: 0 },
  uRoomFrom: { value: new Vector3() },
  uRoomTo: { value: new Vector3(1, 1, 1) },
  uFloor: { value: null as Texture | null },
  uCeiling: { value: null as Texture | null },
  uPlanes: { value: Array.from({ length: TRUE_MIRRORS }, blank) },
  uViews: { value: Array.from({ length: TRUE_MIRRORS }, () => new Matrix4()) },
  uReflections: { value: Array.from({ length: TRUE_MIRRORS }, () => null as Texture | null) },
};

/** Turns a standard material into a mirror. It needs the park position from `addLampLight`. */
export function addReflections(shader: WebGLProgramParametersWithUniforms): void {
  Object.assign(shader.uniforms, seen);
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vParkNormal;')
    .replace(
      '#include <begin_vertex>',
      /* glsl */ `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vParkNormal = mat3(modelMatrix) * mat3(instanceMatrix) * normal;
      #else
        vParkNormal = mat3(modelMatrix) * normal;
      #endif`,
    );
  const look = Array.from(
    { length: TRUE_MIRRORS },
    (_, index) => /* glsl */ `
      if (isOn(uPlanes[${index}], facing)) {
        vec4 at = uViews[${index}] * vec4(vPark, 1.0);
        return texture2D(uReflections[${index}], at.xy / at.w).rgb;
      }`,
  ).join('');
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <common>',
      /* glsl */ `#include <common>
      varying vec3 vParkNormal;
      uniform float uRoom;
      uniform vec3 uRoomFrom;
      uniform vec3 uRoomTo;
      uniform sampler2D uFloor;
      uniform sampler2D uCeiling;
      uniform vec4 uPlanes[${TRUE_MIRRORS}];
      uniform mat4 uViews[${TRUE_MIRRORS}];
      uniform sampler2D uReflections[${TRUE_MIRRORS}];`,
    )
    // After the park position has been declared by the lamp light.
    .replace(
      'void main() {',
      /* glsl */ `
      bool isOn(vec4 plane, vec3 facing) {
        return dot(plane.xyz, facing) > 0.999 && abs(dot(plane.xyz, vPark) + plane.w) < 0.012;
      }
      vec3 reflection() {
        vec3 facing = normalize(vParkNormal);
        ${look}
        // Follow the reflected light on to the floor or the ceiling, through as many more mirrors
        // as it takes. Reflections of a room repeat like tiles, so the picture is simply repeated.
        vec3 way = reflect(normalize(vPark - cameraPosition), facing);
        float level = way.y < 0.0 ? uRoomFrom.y : uRoomTo.y;
        float metres = min((level - vPark.y) / (abs(way.y) < 1e-4 ? 1e-4 : way.y), 90.0);
        vec2 at = (vPark.xz + way.xz * metres - uRoomFrom.xz) / (uRoomTo.xz - uRoomFrom.xz);
        vec3 light = way.y < 0.0 ? texture2D(uFloor, vec2(1.0 - at.x, at.y)).rgb : texture2D(uCeiling, at).rgb;
        // Far away everything blurs into one colour, which is taken from the room itself.
        vec3 haze = 0.17 * (texture2D(uFloor, vec2(0.21, 0.32)).rgb + texture2D(uFloor, vec2(0.77, 0.64)).rgb
          + texture2D(uCeiling, vec2(0.36, 0.71)).rgb + texture2D(uCeiling, vec2(0.66, 0.24)).rgb);
        return mix(haze, light, exp(-metres / ${FADES_OVER}));
      }
      void main() {`,
    )
    .replace(
      '#include <opaque_fragment>',
      /* glsl */ `
      if (uRoom > 0.5) outgoingLight = outgoingLight * 0.12 + reflection() * diffuseColor.rgb;
      #include <opaque_fragment>`,
    );
}

/** Finds the flat pieces of mirror in a model, as it was made. */
export function panelsIn(model: Model): Panel[] {
  const panels: Panel[] = [];
  for (const { geometry, surface } of model.levels[0]?.parts.get('inside') ?? []) {
    if (surface !== 'mirror') continue;
    const position = geometry.getAttribute('position');
    const normal = geometry.getAttribute('normal');
    const index = geometry.index;
    // Corners that share a triangle belong to the same piece of glass.
    const parent = Array.from({ length: position.count }, (_, corner) => corner);
    const root = (corner: number): number => {
      let at = corner;
      while (parent[at] !== at) at = parent[at] = parent[parent[at] as number] as number;
      return at;
    };
    const corners = index?.count ?? position.count;
    for (let at = 0; at < corners; at += 3) {
      const [a, b, c] = [0, 1, 2].map((each) => index?.getX(at + each) ?? at + each) as [
        number,
        number,
        number,
      ];
      parent[root(b)] = root(a);
      parent[root(c)] = root(a);
    }
    const pieces = new Map<number, number[]>();
    for (let corner = 0; corner < position.count; corner++) {
      const piece = pieces.get(root(corner));
      if (piece) piece.push(corner);
      else pieces.set(root(corner), [corner]);
    }
    for (const piece of pieces.values()) {
      const facing = new Vector3().fromBufferAttribute(normal, piece[0] as number).normalize();
      const points = piece.map((corner) => new Vector3().fromBufferAttribute(position, corner));
      const first = points[0] as Vector3;
      const isFlat = points.every(
        (point) => Math.abs(facing.dot(point) - facing.dot(first)) < 0.01,
      );
      // Curved mirrors, and those that lean, always use the cheap way.
      if (!isFlat || Math.abs(facing.y) > 0.01) continue;
      const along = new Vector3(-facing.z, 0, facing.x);
      const reach = points.map((point) => along.dot(point));
      const heights = points.map(({ y }) => y);
      const [left, right] = [Math.min(...reach), Math.max(...reach)];
      const [low, high] = [Math.min(...heights), Math.max(...heights)];
      if ((right - left) * (high - low) < 0.3) continue;
      const middle = first.clone().addScaledVector(along, (left + right) / 2 - along.dot(first));
      middle.y = (low + high) / 2;
      const across = along.multiplyScalar((right - left) / 2);
      panels.push({ normal: facing, middle, across, up: (high - low) / 2 });
    }
  }
  return panels;
}

/** Moves panels to where their building stands. */
export const placePanels = (panels: readonly Panel[], matrix: Matrix4): Panel[] =>
  panels.map(({ normal, middle, across, up }) => ({
    normal: normal.clone().transformDirection(matrix),
    middle: middle.clone().applyMatrix4(matrix),
    across: across.clone().transformDirection(matrix).multiplyScalar(across.length()),
    up,
  }));

/** True if a panel is in the way between two points. */
function blocks(panel: Panel, from: Vector3, to: Vector3): boolean {
  const { normal, middle, across, up } = panel;
  const [a, b] = [
    normal.x * (from.x - middle.x) + normal.z * (from.z - middle.z),
    normal.x * (to.x - middle.x) + normal.z * (to.z - middle.z),
  ];
  if (a > 0 === b > 0) return false;
  const share = a / (a - b);
  const wide = across.x * across.x + across.z * across.z;
  const x = from.x + (to.x - from.x) * share - middle.x;
  const z = from.z + (to.z - from.z) * share - middle.z;
  if (Math.abs(x * across.x + z * across.z) > wide) return false;
  return Math.abs(from.y + (to.y - from.y) * share - middle.y) < up;
}

const SAMPLES = [-0.8, -0.3, 0.3, 0.8];
const sample = new Vector3();
const projected = new Vector3();

/** How much of the view each plane of mirror fills, for those that can be seen. */
export function planesInView(
  panels: readonly Panel[],
  eye: Vector3,
  view: Matrix4,
): Map<string, { plane: Plane; share: number }> {
  const planes = new Map<string, { plane: Plane; share: number }>();
  for (const panel of panels) {
    const { normal, middle, across, up } = panel;
    const front = normal.dot(eye) - normal.dot(middle);
    if (front < 0.02 || front > FURTHEST) continue;
    let share = 0;
    for (const place of SAMPLES) {
      sample.copy(middle).addScaledVector(across, place);
      sample.y = Math.min(middle.y + up * 0.9, Math.max(middle.y - up * 0.9, eye.y));
      const away = sample.distanceTo(eye);
      if (away > FURTHEST) continue;
      projected.copy(sample).applyMatrix4(view);
      if (projected.z > 1 || Math.abs(projected.x) > 1.25) continue;
      // Stop just short of the glass, so that a panel never hides itself.
      projected.copy(sample).lerp(eye, 0.04);
      if (panels.some((other) => other !== panel && blocks(other, eye, projected))) continue;
      share += (across.length() * up * front) / away ** 3;
    }
    if (share === 0) continue;
    const plane = new Plane().setFromNormalAndCoplanarPoint(normal, middle);
    const key = [plane.normal.x, plane.normal.z, plane.constant]
      .map((value) => value.toFixed(2))
      .join();
    const known = planes.get(key);
    if (known) known.share += share;
    else planes.set(key, { plane, share });
  }
  return planes;
}

const TO_TEXTURE = new Matrix4().set(
  ...([0.5, 0, 0, 0.5] as const),
  ...([0, 0.5, 0, 0.5] as const),
  ...([0, 0, 0.5, 0.5] as const),
  ...([0, 0, 0, 1] as const),
);
const [mirrored, ahead, flippedUp] = [new Vector3(), new Vector3(), new Vector3()];
const size = new Vector2();
const cut = new Plane();
const [clip, corner] = [new Vector4(), new Vector4()];

/** Puts a camera behind the glass, looking out through it. */
function lookThrough(plane: Plane, eye: PerspectiveCamera, camera: PerspectiveCamera): Matrix4 {
  const across = (point: Vector3) =>
    point.addScaledVector(plane.normal, -2 * plane.normal.dot(point));
  const away = plane.distanceToPoint(eye.position);
  mirrored.copy(eye.position).addScaledVector(plane.normal, -2 * away);
  across(ahead.set(0, 0, -1).applyQuaternion(eye.quaternion));
  across(flippedUp.set(0, 1, 0).applyQuaternion(eye.quaternion));
  camera.position.copy(mirrored);
  camera.up.copy(flippedUp);
  camera.lookAt(ahead.add(mirrored));
  camera.updateMatrixWorld();
  camera.projectionMatrix.copy(eye.projectionMatrix);
  const view = new Matrix4()
    .copy(TO_TEXTURE)
    .multiply(camera.projectionMatrix)
    .multiply(camera.matrixWorldInverse);
  // Slopes the near edge of the view to lie along the glass, so that nothing behind it shows.
  cut.copy(plane).applyMatrix4(camera.matrixWorldInverse);
  clip.set(cut.normal.x, cut.normal.y, cut.normal.z, cut.constant);
  const { elements } = camera.projectionMatrix;
  corner.set(
    (Math.sign(clip.x) + (elements[8] as number)) / (elements[0] as number),
    (Math.sign(clip.y) + (elements[9] as number)) / (elements[5] as number),
    -1,
    (1 + (elements[10] as number)) / (elements[14] as number),
  );
  clip.multiplyScalar(2 / clip.dot(corner));
  elements[2] = clip.x;
  elements[6] = clip.y;
  elements[10] = clip.z + 1 - 0.002;
  elements[14] = clip.w;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  return view;
}

/** Draws the reflections for whichever building the camera is in. */
export class Mirrors {
  /** One set shows the frame before, inside the reflections of this one. */
  #now: WebGLRenderTarget[] = [];
  #before: WebGLRenderTarget[] = [];
  #floor: WebGLRenderTarget | undefined;
  #ceiling: WebGLRenderTarget | undefined;
  readonly #cameras = Array.from({ length: TRUE_MIRRORS }, () => new PerspectiveCamera());
  readonly #above = new OrthographicCamera();
  #active: ReadonlySet<string> = new Set();
  #room: Room | undefined;
  #frames = 0;
  /** How many true reflections the last frame drew. */
  drawn = 0;

  /**
   * `only` hides everything but the room, or the room without its people, and returns a function
   * that shows it all again.
   */
  render(
    renderer: WebGLRenderer,
    scene: Scene,
    eye: PerspectiveCamera,
    room: Room | undefined,
    panels: readonly Panel[],
    only: (what: 'room' | 'empty room') => () => void,
  ): void {
    this.drawn = 0;
    if (!room || panels.length === 0) {
      if (this.#room) this.#leave();
      return;
    }
    if (this.#room !== room) {
      this.#frames = 0;
      this.#room = room;
    }
    const before = {
      target: renderer.getRenderTarget(),
      shadows: renderer.shadowMap.autoUpdate,
    };
    renderer.shadowMap.autoUpdate = false;
    this.#photograph(renderer, scene, room, only);

    eye.updateMatrixWorld();
    const view = new Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse);
    const planes = [...planesInView(panels, eye.position, view)]
      .map(([key, { plane, share }]) => {
        return { key, plane, share: share * (this.#active.has(key) ? STICKINESS : 1) };
      })
      .sort((a, b) => b.share - a.share)
      .slice(0, TRUE_MIRRORS);
    this.#active = new Set(planes.map(({ key }) => key));
    this.#resize(renderer);
    const restore = only('room');
    const views = planes.map(({ plane }, index) => {
      const camera = this.#cameras[index] as PerspectiveCamera;
      const through = lookThrough(plane, eye, camera);
      renderer.setRenderTarget(this.#now[index] as WebGLRenderTarget);
      renderer.clear();
      renderer.render(scene, camera);
      return through;
    });
    restore();
    renderer.setRenderTarget(before.target);
    renderer.shadowMap.autoUpdate = before.shadows;
    this.drawn = planes.length;
    for (let index = 0; index < TRUE_MIRRORS; index++) {
      const plane = planes[index]?.plane;
      const at = seen.uPlanes.value[index] as Vector4;
      if (plane) at.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
      else at.copy(blank());
      const through = views[index];
      if (through) (seen.uViews.value[index] as Matrix4).copy(through);
      seen.uReflections.value[index] = (this.#now[index] as WebGLRenderTarget).texture;
    }
    [this.#now, this.#before] = [this.#before, this.#now];
    this.#frames++;
  }

  dispose(): void {
    this.#leave();
  }

  #leave(): void {
    for (const each of [...this.#now, ...this.#before, this.#floor, this.#ceiling]) each?.dispose();
    [this.#now, this.#before] = [[], []];
    this.#floor = this.#ceiling = this.#room = undefined;
    this.#active = new Set();
    seen.uRoom.value = 0;
    seen.uFloor.value = seen.uCeiling.value = null;
    seen.uReflections.value.fill(null);
    seen.uPlanes.value.forEach((plane) => plane.copy(blank()));
  }

  #resize(renderer: WebGLRenderer): void {
    renderer
      .getDrawingBufferSize(size)
      .multiplyScalar(SHARPNESS * quality.plan.mirrors)
      .floor();
    for (const set of [this.#now, this.#before]) {
      for (let index = 0; index < TRUE_MIRRORS; index++) {
        const known = set[index];
        if (known) known.setSize(size.x, size.y);
        else set[index] = target(size.x, size.y);
      }
    }
  }

  /** Takes pictures of the floor from above and of the ceiling from below. */
  #photograph(
    renderer: WebGLRenderer,
    scene: Scene,
    { from, to }: Room,
    only: (what: 'empty room') => () => void,
  ): void {
    // The light takes a moment to settle after somebody comes in.
    if (this.#frames > 90 || this.#frames % 6 !== 0) return;
    if (!this.#floor || !this.#ceiling) {
      const make = () => {
        const picture = target(PLAN_PIXELS, PLAN_PIXELS);
        picture.texture.wrapS = picture.texture.wrapT = MirroredRepeatWrapping;
        return picture;
      };
      this.#floor = make();
      this.#ceiling = make();
    }
    const camera = this.#above;
    const [wide, deep] = [(to.x - from.x) / 2, (to.z - from.z) / 2];
    Object.assign(camera, { left: -wide, right: wide, near: 0, far: to.y - from.y });
    const restore = only('empty room');
    seen.uRoom.value = 0;
    // A picture cannot be drawn while it is also being looked at, and WebKit refuses to try.
    seen.uFloor.value = seen.uCeiling.value = null;
    for (const isFloor of [true, false]) {
      const picture = (isFloor ? this.#floor : this.#ceiling) as WebGLRenderTarget;
      // Low z is at the bottom of both. The floor, seen from above that way up, has low x at its
      // right, which the look-up allows for.
      Object.assign(camera, { top: deep, bottom: -deep });
      camera.position.set((from.x + to.x) / 2, from.y + PLAN_HEIGHT, (from.z + to.z) / 2);
      camera.up.set(0, 0, 1);
      camera.lookAt(camera.position.x, camera.position.y + (isFloor ? -1 : 1), camera.position.z);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      renderer.setRenderTarget(picture);
      renderer.clear();
      renderer.render(scene, camera);
    }
    restore();
    seen.uRoom.value = 1;
    seen.uRoomFrom.value.copy(from);
    seen.uRoomTo.value.copy(to);
    seen.uFloor.value = this.#floor.texture;
    seen.uCeiling.value = this.#ceiling.texture;
  }
}

/** Hides everything in a scene that does not belong to the room, and says how to undo that. */
export function hideAllBut(scene: Scene, kept: ReadonlySet<Object3D>): () => void {
  const hidden: Object3D[] = [];
  const visit = (object: Object3D): void => {
    if (kept.has(object)) return;
    let isParent = false;
    object.traverse((child) => {
      isParent ||= child !== object && kept.has(child);
    });
    if (isParent) object.children.forEach(visit);
    else if (object.visible && !('isLight' in object)) {
      object.visible = false;
      hidden.push(object);
    }
  };
  scene.children.forEach(visit);
  return () => {
    for (const object of hidden) object.visible = true;
  };
}
