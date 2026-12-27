<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Treasure Chest

A chest that is too full of gold to close.

![Treasure Chest](../../../public/pictures/scenery-treasure-chest.webp)

## In the game

|                |                         |
| -------------- | ----------------------- |
| Goes           | On the ground           |
| Size           | 1 by 1 tile, 1.6 m high |
| Costs to build | £75                     |

## Model

| File                                                          | What it is     | Size   | Triangles, from near to far | Made by                                                   |
| ------------------------------------------------------------- | -------------- | ------ | --------------------------- | --------------------------------------------------------- |
| [`treasure-chest`](../../../public/models/treasure-chest.glb) | The whole item | 297 KB | 16,984, 5,564, 276          | [Code](../../../scripts/models/sources/treasure-chest.ts) |

Its parts, which the game can move or show one at a time:

- `treasure-chest`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=treasure-chest>.

The numbers come from [its definition](../../../src/simulation/content/scenery/treasure-chest.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
