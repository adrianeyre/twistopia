<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Slush

Sold at the Slush Igloo.

![Slush](../../../docs/screenshots/models/slush.jpg)

## In the game

|                     |                                         |
| ------------------- | --------------------------------------- |
| Kind                | drink                                   |
| Comes from          | [Slush Igloo](../stalls/slush-stall.md) |
| First price         | £3.50                                   |
| Each costs the park | £0.45                                   |

## Model

| File                                        | What it is        | Size  | Triangles, from near to far | Made by                                          |
| ------------------------------------------- | ----------------- | ----- | --------------------------- | ------------------------------------------------ |
| [`slush`](../../../public/models/slush.glb) | What people carry | 43 KB | 4,470, 1,204, 232           | [Code](../../../scripts/models/sources/slush.ts) |

Its parts, which the game can move or show one at a time:

- `slush`: `item`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=slush>.

The numbers come from [its definition](../../../src/simulation/content/stalls/slush-stall.json).

[Things to buy and win](../README.md#things-to-buy-and-win) · [All models](../README.md)
