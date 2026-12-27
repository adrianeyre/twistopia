<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Pine Tree

A tall evergreen with drooping branches.

![Pine Tree](../../../public/pictures/scenery-pine-tree.webp)

## In the game

|                |                       |
| -------------- | --------------------- |
| Goes           | On the ground         |
| Size           | 1 by 1 tile, 8 m high |
| Costs to build | £35                   |

## Model

| File                                                | What it is     | Size   | Triangles, from near to far | Made by                                              |
| --------------------------------------------------- | -------------- | ------ | --------------------------- | ---------------------------------------------------- |
| [`pine-tree`](../../../public/models/pine-tree.glb) | The whole item | 206 KB | 12,044, 3,200, 226          | [Code](../../../scripts/models/sources/pine-tree.ts) |

Its parts, which the game can move or show one at a time:

- `pine-tree`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=pine-tree>.

The numbers come from [its definition](../../../src/simulation/content/scenery/pine-tree.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
