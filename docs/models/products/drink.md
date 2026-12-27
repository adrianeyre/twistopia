<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Drink

Sold at the Drinks Kiosk.

![Drink](../../../docs/screenshots/models/drink.jpg)

## In the game

|                     |                                           |
| ------------------- | ----------------------------------------- |
| Kind                | drink                                     |
| Comes from          | [Drinks Kiosk](../stalls/drinks-stall.md) |
| First price         | £3.20                                     |
| Each costs the park | £0.60                                     |

## Model

| File                                        | What it is        | Size  | Triangles, from near to far | Made by                                          |
| ------------------------------------------- | ----------------- | ----- | --------------------------- | ------------------------------------------------ |
| [`drink`](../../../public/models/drink.glb) | What people carry | 31 KB | 2,464, 532, 112             | [Code](../../../scripts/models/sources/drink.ts) |

Its parts, which the game can move or show one at a time:

- `drink`: `item`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=drink>.

The numbers come from [its definition](../../../src/simulation/content/stalls/drinks-stall.json).

[Things to buy and win](../README.md#things-to-buy-and-win) · [All models](../README.md)
