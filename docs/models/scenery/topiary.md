<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Spiral Topiary

A box tree clipped into a neat spiral.

![Spiral Topiary](../../../public/pictures/scenery-topiary.webp)

## In the game

|                |                         |
| -------------- | ----------------------- |
| Goes           | On the ground           |
| Size           | 1 by 1 tile, 2.3 m high |
| Costs to build | £25                     |

## Model

| File                                            | What it is     | Size   | Triangles, from near to far | Made by                                            |
| ----------------------------------------------- | -------------- | ------ | --------------------------- | -------------------------------------------------- |
| [`topiary`](../../../public/models/topiary.glb) | The whole item | 119 KB | 6,700, 2,942, 236           | [Code](../../../scripts/models/sources/topiary.ts) |

Its parts, which the game can move or show one at a time:

- `topiary`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=topiary>.

The numbers come from [its definition](../../../src/simulation/content/scenery/topiary.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
