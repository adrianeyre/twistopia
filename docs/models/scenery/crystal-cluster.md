<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Crystal Cluster

Tall crystals that shine from the inside.

![Crystal Cluster](../../../public/pictures/scenery-crystal-cluster.webp)

## In the game

|                  |                         |
| ---------------- | ----------------------- |
| Goes             | On the ground           |
| Size             | 1 by 1 tile, 2.6 m high |
| Costs to build   | £85                     |
| Light after dark | Reaches 6 m             |

## Model

| File                                                            | What it is     | Size   | Triangles, from near to far | Made by                                                    |
| --------------------------------------------------------------- | -------------- | ------ | --------------------------- | ---------------------------------------------------------- |
| [`crystal-cluster`](../../../public/models/crystal-cluster.glb) | The whole item | 122 KB | 2,930, 1,366, 468           | [Code](../../../scripts/models/sources/crystal-cluster.ts) |

Its parts, which the game can move or show one at a time:

- `crystal-cluster`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=crystal-cluster>.

The numbers come from [its definition](../../../src/simulation/content/scenery/crystal-cluster.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
