<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Doughnut Dome

Warm ring doughnuts, iced and covered in sprinkles.

![Doughnut Dome](../../../public/pictures/stall-doughnut-stall.webp)

## In the game

|                    |                                     |
| ------------------ | ----------------------------------- |
| Sells              | [Doughnut](../products/doughnut.md) |
| Size               | 1 by 1 tile, 4.9 m high             |
| Serves somebody in | 4 seconds                           |
| Costs to build     | £660                                |
| Research           | £160, after Ice Cream Parlour       |
| Light after dark   | Reaches 6 m                         |

## Model

| File                                                          | What it is      | Size   | Triangles, from near to far | Made by                                                   |
| ------------------------------------------------------------- | --------------- | ------ | --------------------------- | --------------------------------------------------------- |
| [`doughnut-stall`](../../../public/models/doughnut-stall.glb) | The whole Stall | 626 KB | 59,732, 12,006, 954         | [Code](../../../scripts/models/sources/doughnut-stall.ts) |

Its parts, which the game can move or show one at a time:

- `doughnut-stall`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=doughnut-stall>.

The numbers come from [its definition](../../../src/simulation/content/stalls/doughnut-stall.json).

[Stalls](../README.md#stalls) · [All models](../README.md)
