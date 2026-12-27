<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Kapok Tree

A forest giant with roots like walls, and hanging vines.

![Kapok Tree](../../../public/pictures/scenery-kapok-tree.webp)

## In the game

|                |                          |
| -------------- | ------------------------ |
| Goes           | On the ground            |
| Size           | 1 by 1 tile, 12.5 m high |
| Costs to build | £140                     |

## Model

| File                                                  | What it is     | Size   | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | -------------- | ------ | --------------------------- | ----------------------------------------------------- |
| [`kapok-tree`](../../../public/models/kapok-tree.glb) | The whole item | 909 KB | 58,208, 17,068, 2,822       | [Code](../../../scripts/models/sources/kapok-tree.ts) |

Its parts, which the game can move or show one at a time:

- `kapok-tree`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=kapok-tree>.

The numbers come from [its definition](../../../src/simulation/content/scenery/kapok-tree.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
