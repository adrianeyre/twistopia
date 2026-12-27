<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Hay and Barrels

Bales, sacks and a barrel of apples, ready for the winter.

![Hay and Barrels](../../../public/pictures/scenery-hay-and-barrels.webp)

## In the game

|                |                         |
| -------------- | ----------------------- |
| Goes           | On the ground           |
| Size           | 1 by 1 tile, 1.8 m high |
| Costs to build | £45                     |

## Model

| File                                                            | What it is     | Size   | Triangles, from near to far | Made by                                                    |
| --------------------------------------------------------------- | -------------- | ------ | --------------------------- | ---------------------------------------------------------- |
| [`hay-and-barrels`](../../../public/models/hay-and-barrels.glb) | The whole item | 141 KB | 9,160, 3,054, 606           | [Code](../../../scripts/models/sources/hay-and-barrels.ts) |

Its parts, which the game can move or show one at a time:

- `hay-and-barrels`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=hay-and-barrels>.

The numbers come from [its definition](../../../src/simulation/content/scenery/hay-and-barrels.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
