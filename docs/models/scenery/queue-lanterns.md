<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Queue Lanterns

Paper lanterns hung over a queue line.

![Queue Lanterns](../../../public/pictures/scenery-queue-lanterns.webp)

## In the game

|                  |                         |
| ---------------- | ----------------------- |
| Goes             | Over a queue line       |
| Size             | 1 by 1 tile, 3.4 m high |
| Costs to build   | £50                     |
| Light after dark | Reaches 6 m             |

## Model

| File                                                          | What it is     | Size   | Triangles, from near to far | Made by                                                   |
| ------------------------------------------------------------- | -------------- | ------ | --------------------------- | --------------------------------------------------------- |
| [`queue-lanterns`](../../../public/models/queue-lanterns.glb) | The whole item | 228 KB | 12,438, 4,942, 288          | [Code](../../../scripts/models/sources/queue-lanterns.ts) |

Its parts, which the game can move or show one at a time:

- `queue-lanterns`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=queue-lanterns>.

The numbers come from [its definition](../../../src/simulation/content/scenery/queue-lanterns.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
