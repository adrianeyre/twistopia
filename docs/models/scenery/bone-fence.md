<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Bone Fence

Curved tusks and old bones, tied together with hide.

![Bone Fence](../../../public/pictures/scenery-bone-fence.webp)

## In the game

|                |                          |
| -------------- | ------------------------ |
| Goes           | Along the side of a tile |
| Size           | 1 by 1 tile, 1.2 m high  |
| Costs to build | £13                      |

## Model

| File                                                  | What it is     | Size  | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | -------------- | ----- | --------------------------- | ----------------------------------------------------- |
| [`bone-fence`](../../../public/models/bone-fence.glb) | The whole item | 84 KB | 6,520, 1,848, 160           | [Code](../../../scripts/models/sources/bone-fence.ts) |

Its parts, which the game can move or show one at a time:

- `bone-fence`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=bone-fence>.

The numbers come from [its definition](../../../src/simulation/content/scenery/bone-fence.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
