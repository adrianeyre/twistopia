<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Umbrella Stand

Umbrella hats that keep the rain off for the rest of the day.

![Umbrella Stand](../../../public/pictures/stall-umbrella-stall.webp)

## In the game

|                    |                                             |
| ------------------ | ------------------------------------------- |
| Sells              | [Umbrella hat](../products/umbrella-hat.md) |
| Size               | 1 by 1 tile, 4 m high                       |
| Serves somebody in | 5 seconds                                   |
| Costs to build     | £600                                        |
| Research           | £130, after Hat Stand                       |
| Light after dark   | Reaches 6 m                                 |

## Model

| File                                                          | What it is      | Size   | Triangles, from near to far | Made by                                                   |
| ------------------------------------------------------------- | --------------- | ------ | --------------------------- | --------------------------------------------------------- |
| [`umbrella-stall`](../../../public/models/umbrella-stall.glb) | The whole Stall | 362 KB | 24,326, 8,520, 296          | [Code](../../../scripts/models/sources/umbrella-stall.ts) |

Its parts, which the game can move or show one at a time:

- `umbrella-stall`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=umbrella-stall>.

The numbers come from [its definition](../../../src/simulation/content/stalls/umbrella-stall.json).

[Stalls](../README.md#stalls) · [All models](../README.md)
