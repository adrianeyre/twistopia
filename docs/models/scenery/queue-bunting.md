<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Queue Bunting

Rows of flags over a queue line.

![Queue Bunting](../../../public/pictures/scenery-queue-bunting.webp)

## In the game

|                |                         |
| -------------- | ----------------------- |
| Goes           | Over a queue line       |
| Size           | 1 by 1 tile, 3.2 m high |
| Costs to build | £30                     |

## Model

| File                                                        | What it is     | Size  | Triangles, from near to far | Made by                                                  |
| ----------------------------------------------------------- | -------------- | ----- | --------------------------- | -------------------------------------------------------- |
| [`queue-bunting`](../../../public/models/queue-bunting.glb) | The whole item | 73 KB | 4,352, 1,232, 152           | [Code](../../../scripts/models/sources/queue-bunting.ts) |

Its parts, which the game can move or show one at a time:

- `queue-bunting`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=queue-bunting>.

The numbers come from [its definition](../../../src/simulation/content/scenery/queue-bunting.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
