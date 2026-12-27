<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Hat

Sold at the Hat Stand.

![Hat](../../../docs/screenshots/models/hat.jpg)

## In the game

|                     |                                     |
| ------------------- | ----------------------------------- |
| Kind                | keepsake                            |
| Comes from          | [Hat Stand](../stalls/hat-stall.md) |
| First price         | £9                                  |
| Each costs the park | £2.50                               |

## Model

| File                                    | What it is        | Size   | Triangles, from near to far | Made by                                        |
| --------------------------------------- | ----------------- | ------ | --------------------------- | ---------------------------------------------- |
| [`hat`](../../../public/models/hat.glb) | What people carry | 132 KB | 9,552, 3,662, 860           | [Code](../../../scripts/models/sources/hat.ts) |

Its parts, which the game can move or show one at a time:

- `hat`: `item`, `item-2`, `item-3`, `item-4`, `item-5`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=hat>.

The numbers come from [its definition](../../../src/simulation/content/stalls/hat-stall.json).

[Things to buy and win](../README.md#things-to-buy-and-win) · [All models](../README.md)
