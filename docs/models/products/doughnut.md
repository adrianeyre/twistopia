<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Doughnut

Sold at the Doughnut Dome.

![Doughnut](../../../docs/screenshots/models/doughnut.jpg)

## In the game

|                     |                                              |
| ------------------- | -------------------------------------------- |
| Kind                | food                                         |
| Comes from          | [Doughnut Dome](../stalls/doughnut-stall.md) |
| First price         | £3.80                                        |
| Each costs the park | £0.70                                        |

## Model

| File                                              | What it is        | Size  | Triangles, from near to far | Made by                                             |
| ------------------------------------------------- | ----------------- | ----- | --------------------------- | --------------------------------------------------- |
| [`doughnut`](../../../public/models/doughnut.glb) | What people carry | 60 KB | 5,156, 1,268, 196           | [Code](../../../scripts/models/sources/doughnut.ts) |

Its parts, which the game can move or show one at a time:

- `doughnut`: `item`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=doughnut>.

The numbers come from [its definition](../../../src/simulation/content/stalls/doughnut-stall.json).

[Things to buy and win](../README.md#things-to-buy-and-win) · [All models](../README.md)
