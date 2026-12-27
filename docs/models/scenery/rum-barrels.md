<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Barrels and Crates

Cargo in a heap, all tied up with rope.

![Barrels and Crates](../../../public/pictures/scenery-rum-barrels.webp)

## In the game

|                |                         |
| -------------- | ----------------------- |
| Goes           | On the ground           |
| Size           | 1 by 1 tile, 1.6 m high |
| Costs to build | £45                     |

## Model

| File                                                    | What it is     | Size   | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ------ | --------------------------- | ------------------------------------------------------ |
| [`rum-barrels`](../../../public/models/rum-barrels.glb) | The whole item | 204 KB | 11,364, 6,136, 582          | [Code](../../../scripts/models/sources/rum-barrels.ts) |

Its parts, which the game can move or show one at a time:

- `rum-barrels`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=rum-barrels>.

The numbers come from [its definition](../../../src/simulation/content/scenery/rum-barrels.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
