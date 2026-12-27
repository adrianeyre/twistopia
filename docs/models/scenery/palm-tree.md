<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Palm Tree

A leaning palm for a sunnier corner.

![Palm Tree](../../../public/pictures/scenery-palm-tree.webp)

## In the game

|                |                         |
| -------------- | ----------------------- |
| Goes           | On the ground           |
| Size           | 1 by 1 tile, 6.1 m high |
| Costs to build | £45                     |

## Model

| File                                                | What it is     | Size   | Triangles, from near to far | Made by                                              |
| --------------------------------------------------- | -------------- | ------ | --------------------------- | ---------------------------------------------------- |
| [`palm-tree`](../../../public/models/palm-tree.glb) | The whole item | 132 KB | 8,778, 2,386, 272           | [Code](../../../scripts/models/sources/palm-tree.ts) |

Its parts, which the game can move or show one at a time:

- `palm-tree`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=palm-tree>.

The numbers come from [its definition](../../../src/simulation/content/scenery/palm-tree.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
