<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Iron Fence

Black railings with gold tips.

![Iron Fence](../../../public/pictures/scenery-iron-fence.webp)

## In the game

|                |                          |
| -------------- | ------------------------ |
| Goes           | Along the side of a tile |
| Size           | 1 by 1 tile, 1.2 m high  |
| Costs to build | £15                      |

## Model

| File                                                  | What it is     | Size   | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | -------------- | ------ | --------------------------- | ----------------------------------------------------- |
| [`iron-fence`](../../../public/models/iron-fence.glb) | The whole item | 100 KB | 7,332, 2,628, 260           | [Code](../../../scripts/models/sources/iron-fence.ts) |

Its parts, which the game can move or show one at a time:

- `iron-fence`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=iron-fence>.

The numbers come from [its definition](../../../src/simulation/content/scenery/iron-fence.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
