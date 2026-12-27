<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Queue Screen

A picture show for people who are waiting.

![Queue Screen](../../../public/pictures/scenery-queue-screen.webp)

## In the game

|                  |                       |
| ---------------- | --------------------- |
| Goes             | Over a queue line     |
| Size             | 1 by 1 tile, 4 m high |
| Costs to build   | £90                   |
| Light after dark | Reaches 6 m           |

## Model

| File                                                      | What it is     | Size   | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | -------------- | ------ | --------------------------- | ------------------------------------------------------- |
| [`queue-screen`](../../../public/models/queue-screen.glb) | The whole item | 153 KB | 8,095, 2,591, 277           | [Code](../../../scripts/models/sources/queue-screen.ts) |

Its parts, which the game can move or show one at a time:

- `queue-screen`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=queue-screen>.

The numbers come from [its definition](../../../src/simulation/content/scenery/queue-screen.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
