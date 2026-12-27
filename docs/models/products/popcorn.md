<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Popcorn

Sold at the Popcorn Box.

![Popcorn](../../../docs/screenshots/models/popcorn.jpg)

## In the game

|                     |                                           |
| ------------------- | ----------------------------------------- |
| Kind                | food                                      |
| Comes from          | [Popcorn Box](../stalls/popcorn-stall.md) |
| First price         | £3                                        |
| Each costs the park | £0.25                                     |

## Model

| File                                            | What it is        | Size  | Triangles, from near to far | Made by                                            |
| ----------------------------------------------- | ----------------- | ----- | --------------------------- | -------------------------------------------------- |
| [`popcorn`](../../../public/models/popcorn.glb) | What people carry | 63 KB | 6,468, 968, 188             | [Code](../../../scripts/models/sources/popcorn.ts) |

Its parts, which the game can move or show one at a time:

- `popcorn`: `item`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=popcorn>.

The numbers come from [its definition](../../../src/simulation/content/stalls/popcorn-stall.json).

[Things to buy and win](../README.md#things-to-buy-and-win) · [All models](../README.md)
