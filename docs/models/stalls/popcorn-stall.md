<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Popcorn Box

A cheap, giant box of popcorn that lasts for ages and makes people thirsty.

![Popcorn Box](../../../public/pictures/stall-popcorn-stall.webp)

## In the game

|                    |                                   |
| ------------------ | --------------------------------- |
| Sells              | [Popcorn](../products/popcorn.md) |
| Size               | 1 by 1 tile, 4.2 m high           |
| Serves somebody in | 3 seconds                         |
| Costs to build     | £560                              |
| Research           | £100, after Candyfloss Cart       |
| Light after dark   | Reaches 6 m                       |

## Model

| File                                                        | What it is      | Size   | Triangles, from near to far | Made by                                                  |
| ----------------------------------------------------------- | --------------- | ------ | --------------------------- | -------------------------------------------------------- |
| [`popcorn-stall`](../../../public/models/popcorn-stall.glb) | The whole Stall | 544 KB | 56,889, 7,333, 1,358        | [Code](../../../scripts/models/sources/popcorn-stall.ts) |

Its parts, which the game can move or show one at a time:

- `popcorn-stall`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=popcorn-stall>.

The numbers come from [its definition](../../../src/simulation/content/stalls/popcorn-stall.json).

[Stalls](../README.md#stalls) · [All models](../README.md)
