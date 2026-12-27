<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Sword in the Stone

Everybody is welcome to give it a pull. Nobody has moved it yet.

![Sword in the Stone](../../../public/pictures/scenery-sword-in-stone.webp)

## In the game

|                |                         |
| -------------- | ----------------------- |
| Goes           | On the ground           |
| Size           | 1 by 1 tile, 2.1 m high |
| Costs to build | £75                     |

## Model

| File                                                          | What it is     | Size   | Triangles, from near to far | Made by                                                   |
| ------------------------------------------------------------- | -------------- | ------ | --------------------------- | --------------------------------------------------------- |
| [`sword-in-stone`](../../../public/models/sword-in-stone.glb) | The whole item | 214 KB | 14,208, 5,260, 692          | [Code](../../../scripts/models/sources/sword-in-stone.ts) |

Its parts, which the game can move or show one at a time:

- `sword-in-stone`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=sword-in-stone>.

The numbers come from [its definition](../../../src/simulation/content/scenery/sword-in-stone.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
