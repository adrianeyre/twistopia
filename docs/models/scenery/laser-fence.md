<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Laser Fence

White posts with three beams of harmless blue light between them.

![Laser Fence](../../../public/pictures/scenery-laser-fence.webp)

## In the game

|                |                          |
| -------------- | ------------------------ |
| Goes           | Along the side of a tile |
| Size           | 1 by 1 tile, 1.2 m high  |
| Costs to build | £14                      |

## Model

| File                                                    | What it is     | Size  | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ----- | --------------------------- | ------------------------------------------------------ |
| [`laser-fence`](../../../public/models/laser-fence.glb) | The whole item | 83 KB | 6,054, 1,836, 264           | [Code](../../../scripts/models/sources/laser-fence.ts) |

Its parts, which the game can move or show one at a time:

- `laser-fence`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=laser-fence>.

The numbers come from [its definition](../../../src/simulation/content/scenery/laser-fence.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
