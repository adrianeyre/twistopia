import {
  BufferGeometry,
  CircleGeometry,
  Color,
  ConeGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Shape,
  Vector3,
} from 'three';
import type { Material } from 'three';
import type { LandAction } from '../../simulation/building/land.ts';

/**
 * A block of ground, cut out of the park so that its layers show, for a picture of each thing that
 * the Player can do to the land. It is far smaller than the real thing, so that its shape is clear.
 */
export type Dig = LandAction | 'lake' | 'fill';

const HALF = 6;
const DEEP = 3.4;
const CELLS = 120;
const WATER = -0.32;
const COLOURS = { up: '#3f9b57', down: '#e0662b', along: '#2f7fd0' } as const;

const smooth = (from: number, to: number, value: number): number => {
  const share = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return share * share * (3 - 2 * share);
};
/** Small dips and rises, so that the grass is never quite level. */
const roughness = (x: number, z: number): number =>
  (Math.sin(x * 1.7 + 1) * Math.cos(z * 1.3) + Math.sin(x * 3.1 - z * 2.3) * 0.5) * 0.05;
const lakeFloor = (x: number, z: number): number => {
  const shore = Math.hypot(x / 4.7, z / 4.2) + Math.sin(Math.atan2(z, x) * 3) * 0.05;
  return -1.7 * smooth(1.02, 0.72, shore);
};

const HEIGHTS: Readonly<Record<Dig, (x: number, z: number) => number>> = {
  raise: (x, z) => 2.7 * smooth(4.9, 0.6, Math.hypot(x, z)) + roughness(x, z),
  lower: (x, z) => -2.3 * smooth(4.6, 1.3, Math.hypot(x, z)) + roughness(x, z),
  // Hills on one side, and level ground where they have been cleared.
  flatten: (x, z) => {
    const hills = 1.5 + Math.sin(x * 1.15 + 0.6) * 0.75 + Math.cos(z * 1.25 + x * 0.5) * 0.6;
    return smooth(0.5, -0.9, x) * Math.max(0, hills) * smooth(6.6, 4.6, Math.abs(z));
  },
  lake: (x, z) => lakeFloor(x, z) + roughness(x, z),
  fill: (x, z) =>
    mix(lakeFloor(x, z), 0, smooth(-0.6, 0.7, x + Math.sin(z * 2) * 0.2)) + roughness(x, z),
};
const mix = (from: number, to: number, share: number) => from + (to - from) * share;

const [GRASS, LIT, SOIL, CLAY, STONE, SAND] = [
  ...['#5f9a3c', '#83b552', '#6b4a30', '#94683f', '#a08a70', '#d3bd8a'],
].map((colour) => new Color(colour)) as [Color, Color, Color, Color, Color, Color];

/** True where the ground is bare: newly turned earth, or the edge and bed of a lake. */
function bareness(kind: Dig, x: number, z: number, y: number): number {
  if (kind === 'lake') return smooth(-0.12, -0.34, y);
  if (kind !== 'fill') return 0;
  const lake = smooth(
    1.08,
    0.98,
    Math.hypot(x / 4.7, z / 4.2) + Math.sin(Math.atan2(z, x) * 3) * 0.05,
  );
  return Math.max(smooth(-0.12, -0.34, y), lake);
}

function surface(kind: Dig): BufferGeometry {
  const height = HEIGHTS[kind];
  const geometry = new PlaneGeometry(HALF * 2, HALF * 2, CELLS, CELLS).rotateX(-Math.PI / 2);
  const position = geometry.getAttribute('position');
  const colours: number[] = [];
  const colour = new Color();
  for (let index = 0; index < position.count; index++) {
    const [x, z] = [position.getX(index), position.getZ(index)];
    const y = height(x, z);
    position.setY(index, y);
    const patch = 0.5 + 0.5 * Math.sin(x * 2.1 + Math.sin(z * 1.7) * 1.4) * Math.cos(z * 1.9);
    colour.copy(GRASS).lerp(LIT, patch * 0.75);
    const isDry = kind === 'fill' && y > WATER;
    colour.lerp(isDry ? CLAY : SAND, bareness(kind, x, z, y));
    colours.push(...colour.toArray());
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** The four cut sides, with a layer of turf, then soil, clay and stone. */
function sides(kind: Dig): BufferGeometry {
  const height = HEIGHTS[kind];
  const [positions, colours, indices]: [number[], number[], number[]] = [[], [], []];
  const layers = [
    [0, GRASS],
    [0.16, GRASS],
    [0.17, SOIL],
    [0.95, SOIL],
    [1.05, CLAY],
    [2.0, CLAY],
    [2.1, STONE],
    [9, STONE],
  ] as const;
  for (let side = 0; side < 4; side++) {
    const [sin, cos] = [
      Math.round(Math.sin((side * Math.PI) / 2)),
      Math.round(Math.cos((side * Math.PI) / 2)),
    ];
    const first = positions.length / 3;
    for (let column = 0; column <= CELLS; column++) {
      const along = -HALF + (column / CELLS) * HALF * 2;
      const [x, z] = [along * cos + HALF * sin, HALF * cos - along * sin];
      const top = height(x, z);
      const wave = Math.sin(along * 2.3 + side) * 0.09 + Math.sin(along * 5.1) * 0.04;
      for (const [depth, colour] of layers) {
        const drop = depth > 0.2 ? depth + wave : depth;
        positions.push(x, Math.max(-DEEP, top - drop), z);
        colours.push(...colour.toArray());
      }
    }
    for (let column = 0; column < CELLS; column++) {
      for (let row = 0; row < layers.length - 1; row++) {
        const a = first + column * layers.length + row;
        const b = a + layers.length;
        indices.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** The same spread of places every time, so that a picture can be taken again. */
const spread = (index: number, salt: number): number => {
  const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
};

function blades(kind: Dig): InstancedMesh {
  const count = 5_200;
  const material = new MeshStandardMaterial({ roughness: 0.9 });
  const mesh = new InstancedMesh(
    new ConeGeometry(0.022, 0.2, 4).translate(0, 0.09, 0),
    material,
    count,
  );
  const [matrix, turn, colour] = [new Matrix4(), new Quaternion(), new Color()];
  let placed = 0;
  for (let index = 0; index < count; index++) {
    const [x, z] = [(spread(index, 1) - 0.5) * 11.9, (spread(index, 2) - 0.5) * 11.9];
    const y = HEIGHTS[kind](x, z);
    if (bareness(kind, x, z, y) > 0.3) continue;
    turn.setFromAxisAngle(
      new Vector3(spread(index, 3) - 0.5, 0, spread(index, 4) - 0.5).normalize(),
      0.45,
    );
    const size = 0.6 + spread(index, 5) * 0.8;
    mesh.setMatrixAt(
      placed,
      matrix.compose(new Vector3(x, y, z), turn, new Vector3(size, size, size)),
    );
    mesh.setColorAt(placed, colour.copy(GRASS).lerp(LIT, spread(index, 6)));
    placed++;
  }
  mesh.count = placed;
  return mesh;
}

/** Stones, some of them showing in the cut sides. */
function stones(kind: Dig): InstancedMesh {
  const material = new MeshStandardMaterial({ roughness: 0.95, flatShading: true });
  const mesh = new InstancedMesh(new IcosahedronGeometry(1, 1), material, 60);
  const [matrix, turn, colour] = [new Matrix4(), new Quaternion(), new Color()];
  for (let index = 0; index < 60; index++) {
    const along = (spread(index, 7) - 0.5) * 11.4;
    const side = index % 4;
    const [sin, cos] = [
      Math.round(Math.sin((side * Math.PI) / 2)),
      Math.round(Math.cos((side * Math.PI) / 2)),
    ];
    const [x, z] = [along * cos + HALF * sin, HALF * cos - along * sin];
    const y = Math.max(-DEEP + 0.15, HEIGHTS[kind](x, z) - 0.6 - spread(index, 8) * 2.6);
    turn.setFromAxisAngle(new Vector3(1, spread(index, 9), 0.4).normalize(), spread(index, 10) * 6);
    const size = 0.07 + spread(index, 11) * 0.16;
    mesh.setMatrixAt(
      index,
      matrix.compose(new Vector3(x, y, z), turn, new Vector3(size, size * 0.75, size)),
    );
    mesh.setColorAt(index, colour.set('#b7ab99').lerp(STONE, spread(index, 12)));
  }
  return mesh;
}

/** A solid arrow. It points up until it is turned. */
function arrow(colour: string): Mesh {
  const shape = new Shape();
  const points = [
    [-0.48, 0],
    [0.48, 0],
    [0.48, 1.35],
    [1.15, 1.35],
    [0, 2.75],
    [-1.15, 1.35],
    [-0.48, 1.35],
  ] as const;
  points.forEach(([x, y], index) => (index === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)));
  const geometry = new ExtrudeGeometry(shape, {
    depth: 0.4,
    bevelSize: 0.1,
    bevelThickness: 0.1,
    bevelSegments: 6,
  }).translate(0, 0, -0.2);
  const material = new MeshPhysicalMaterial({ color: colour, roughness: 0.32, clearcoat: 0.8 });
  return new Mesh(geometry, material);
}

/** `turn` is how far round the camera is, in radians, so that arrows can face it. */
export function earth(kind: Dig, turn: number): Group {
  const group = new Group();
  const soil = new MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  group.add(new Mesh(surface(kind), soil), new Mesh(sides(kind), soil), blades(kind), stones(kind));
  if (kind === 'lake' || kind === 'fill') {
    // It lies inside the lake, and is under the ground everywhere else.
    const water = new PlaneGeometry(9.8, 9.8, 90, 90).rotateX(-Math.PI / 2);
    const position = water.getAttribute('position');
    for (let index = 0; index < position.count; index++) {
      const [x, z] = [position.getX(index), position.getZ(index)];
      const ripple = Math.sin(x * 5 + Math.sin(z * 3) * 1.3) * Math.cos(z * 4.2 + x);
      position.setY(index, WATER + ripple * 0.018);
    }
    water.computeVertexNormals();
    const look = { color: '#2b95c4', roughness: 0.06, transparent: true, opacity: 0.84 };
    const lake = new Mesh(water, new MeshPhysicalMaterial({ ...look, clearcoat: 1 }));
    lake.name = LAKE;
    group.add(lake);
  }
  const pointer = arrow(
    kind === 'raise' ? COLOURS.up : kind === 'flatten' ? COLOURS.along : COLOURS.down,
  );
  pointer.rotation.y = turn;
  if (kind === 'raise') pointer.position.y = 3.1;
  else if (kind === 'lower') {
    pointer.rotation.z = Math.PI;
    pointer.position.y = 2.4;
  } else if (kind === 'flatten') {
    // It lies in front of the hills, and points at the ones that are next to go.
    pointer.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
    pointer.position.set(4.6, 0.55, 1.2);
  } else pointer.visible = false;
  if (pointer.visible) group.add(pointer);

  const table = new Mesh(
    new CircleGeometry(400, 64).rotateX(-Math.PI / 2).translate(0, -DEEP, 0),
    new MeshStandardMaterial({ color: '#dbe8ee', roughness: 1 }),
  );
  table.name = TABLE;
  group.add(table);
  group.traverse((child) => {
    child.castShadow = child.name !== TABLE && child.name !== LAKE;
    child.receiveShadow = true;
  });
  return group;
}
/** What the block stands on, which goes on far past the edges of the picture. */
export const TABLE = 'table';
const LAKE = 'lake';

/** Frees everything that one block made. */
export function freeEarth(group: Group): void {
  group.traverse((child) => {
    const mesh = child as Mesh<BufferGeometry, Material>;
    if (!mesh.isMesh) return;
    mesh.geometry.dispose();
    mesh.material.dispose();
  });
}
