<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Stone Well

A deep well with a tiled roof, and a bucket on a rope.

![Stone Well](../../../public/pictures/scenery-stone-well.webp)

## In the game

|                |                         |
| -------------- | ----------------------- |
| Goes           | On the ground           |
| Size           | 1 by 1 tile, 2.9 m high |
| Costs to build | £80                     |

## Model

| File                                                  | What it is     | Size   | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | -------------- | ------ | --------------------------- | ----------------------------------------------------- |
| [`stone-well`](../../../public/models/stone-well.glb) | The whole item | 159 KB | 8,848, 3,002, 548           | [Code](../../../scripts/models/sources/stone-well.ts) |

Its parts, which the game can move or show one at a time:

- `stone-well`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=stone-well>.

The numbers come from [its definition](../../../src/simulation/content/scenery/stone-well.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
