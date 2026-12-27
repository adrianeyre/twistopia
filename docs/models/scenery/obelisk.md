<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Obelisk

A needle of pink stone, carved with pictures and tipped with gold.

![Obelisk](../../../public/pictures/scenery-obelisk.webp)

## In the game

|                |                         |
| -------------- | ----------------------- |
| Goes           | On the ground           |
| Size           | 1 by 1 tile, 7.4 m high |
| Costs to build | £120                    |

## Model

| File                                            | What it is     | Size   | Triangles, from near to far | Made by                                            |
| ----------------------------------------------- | -------------- | ------ | --------------------------- | -------------------------------------------------- |
| [`obelisk`](../../../public/models/obelisk.glb) | The whole item | 345 KB | 28,030, 11,836, 152         | [Code](../../../scripts/models/sources/obelisk.ts) |

Its parts, which the game can move or show one at a time:

- `obelisk`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=obelisk>.

The numbers come from [its definition](../../../src/simulation/content/scenery/obelisk.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
