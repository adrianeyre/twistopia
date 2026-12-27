<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Oak Tree

A leafy tree.

![Oak Tree](../../../public/pictures/scenery-oak-tree.webp)

## In the game

|                |                       |
| -------------- | --------------------- |
| Goes           | On the ground         |
| Size           | 1 by 1 tile, 7 m high |
| Costs to build | £60                   |

## Model

| File                                              | What it is     | Size   | Triangles, from near to far | Made by                                             |
| ------------------------------------------------- | -------------- | ------ | --------------------------- | --------------------------------------------------- |
| [`oak-tree`](../../../public/models/oak-tree.glb) | The whole item | 236 KB | 14,490, 4,508, 1,070        | [Code](../../../scripts/models/sources/oak-tree.ts) |

Its parts, which the game can move or show one at a time:

- `oak-tree`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=oak-tree>.

The numbers come from [its definition](../../../src/simulation/content/scenery/oak-tree.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
