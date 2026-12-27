<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Pizza slice

Sold at the Pizza Oven.

![Pizza slice](../../../docs/screenshots/models/pizza-slice.jpg)

## In the game

|                     |                                        |
| ------------------- | -------------------------------------- |
| Kind                | food                                   |
| Comes from          | [Pizza Oven](../stalls/pizza-stall.md) |
| First price         | £6.20                                  |
| Each costs the park | £1.70                                  |

## Model

| File                                                    | What it is        | Size  | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | ----------------- | ----- | --------------------------- | ------------------------------------------------------ |
| [`pizza-slice`](../../../public/models/pizza-slice.glb) | What people carry | 32 KB | 2,128, 452, 232             | [Code](../../../scripts/models/sources/pizza-slice.ts) |

Its parts, which the game can move or show one at a time:

- `pizza-slice`: `item`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=pizza-slice>.

The numbers come from [its definition](../../../src/simulation/content/stalls/pizza-stall.json).

[Things to buy and win](../README.md#things-to-buy-and-win) · [All models](../README.md)
