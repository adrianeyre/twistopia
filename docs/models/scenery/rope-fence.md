<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Rope Fence

Two slack ropes between wooden posts.

![Rope Fence](../../../public/pictures/scenery-rope-fence.webp)

## In the game

|                |                          |
| -------------- | ------------------------ |
| Goes           | Along the side of a tile |
| Size           | 1 by 1 tile, 1 m high    |
| Costs to build | £6                       |

## Model

| File                                                  | What it is     | Size  | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | -------------- | ----- | --------------------------- | ----------------------------------------------------- |
| [`rope-fence`](../../../public/models/rope-fence.glb) | The whole item | 58 KB | 3,936, 1,248, 156           | [Code](../../../scripts/models/sources/rope-fence.ts) |

Its parts, which the game can move or show one at a time:

- `rope-fence`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=rope-fence>.

The numbers come from [its definition](../../../src/simulation/content/scenery/rope-fence.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
