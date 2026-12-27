<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Chips

Sold at the Chip Van.

![Chips](../../../docs/screenshots/models/chips.jpg)

## In the game

|                     |                                     |
| ------------------- | ----------------------------------- |
| Kind                | food                                |
| Comes from          | [Chip Van](../stalls/chip-stall.md) |
| First price         | £4.50                               |
| Each costs the park | £0.90                               |

## Model

| File                                        | What it is        | Size  | Triangles, from near to far | Made by                                          |
| ------------------------------------------- | ----------------- | ----- | --------------------------- | ------------------------------------------------ |
| [`chips`](../../../public/models/chips.glb) | What people carry | 47 KB | 3,024, 310, 112             | [Code](../../../scripts/models/sources/chips.ts) |

Its parts, which the game can move or show one at a time:

- `chips`: `item`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=chips>.

The numbers come from [its definition](../../../src/simulation/content/stalls/chip-stall.json).

[Things to buy and win](../README.md#things-to-buy-and-win) · [All models](../README.md)
