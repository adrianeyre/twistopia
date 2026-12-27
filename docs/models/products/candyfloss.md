<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Candyfloss

Sold at the Candyfloss Cart.

![Candyfloss](../../../docs/screenshots/models/candyfloss.jpg)

## In the game

|                     |                                                  |
| ------------------- | ------------------------------------------------ |
| Kind                | food                                             |
| Comes from          | [Candyfloss Cart](../stalls/candyfloss-stall.md) |
| First price         | £3.60                                            |
| Each costs the park | £0.30                                            |

## Model

| File                                                  | What it is        | Size  | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | ----------------- | ----- | --------------------------- | ----------------------------------------------------- |
| [`candyfloss`](../../../public/models/candyfloss.glb) | What people carry | 77 KB | 7,528, 1,720, 346           | [Code](../../../scripts/models/sources/candyfloss.ts) |

Its parts, which the game can move or show one at a time:

- `candyfloss`: `item`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=candyfloss>.

The numbers come from [its definition](../../../src/simulation/content/stalls/candyfloss-stall.json).

[Things to buy and win](../README.md#things-to-buy-and-win) · [All models](../README.md)
