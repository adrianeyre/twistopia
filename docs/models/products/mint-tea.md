<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Mint tea

Sold at the Mint Teapot.

![Mint tea](../../../docs/screenshots/models/mint-tea.jpg)

## In the game

|                     |                                       |
| ------------------- | ------------------------------------- |
| Kind                | drink                                 |
| Comes from          | [Mint Teapot](../stalls/tea-stall.md) |
| First price         | £3.40                                 |
| Each costs the park | £0.45                                 |

## Model

| File                                              | What it is        | Size  | Triangles, from near to far | Made by                                             |
| ------------------------------------------------- | ----------------- | ----- | --------------------------- | --------------------------------------------------- |
| [`mint-tea`](../../../public/models/mint-tea.glb) | What people carry | 32 KB | 1,790, 686, 268             | [Code](../../../scripts/models/sources/mint-tea.ts) |

Its parts, which the game can move or show one at a time:

- `mint-tea`: `item`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=mint-tea>.

The numbers come from [its definition](../../../src/simulation/content/stalls/tea-stall.json).

[Things to buy and win](../README.md#things-to-buy-and-win) · [All models](../README.md)
