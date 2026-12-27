<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Castle Wall

A low stone wall with battlements and painted shields.

![Castle Wall](../../../public/pictures/scenery-castle-wall.webp)

## In the game

|                |                          |
| -------------- | ------------------------ |
| Goes           | Along the side of a tile |
| Size           | 1 by 1 tile, 1.2 m high  |
| Costs to build | £14                      |

## Model

| File                                                    | What it is     | Size   | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ------ | --------------------------- | ------------------------------------------------------ |
| [`castle-wall`](../../../public/models/castle-wall.glb) | The whole item | 105 KB | 6,520, 1,624, 596           | [Code](../../../scripts/models/sources/castle-wall.ts) |

Its parts, which the game can move or show one at a time:

- `castle-wall`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=castle-wall>.

The numbers come from [its definition](../../../src/simulation/content/scenery/castle-wall.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
