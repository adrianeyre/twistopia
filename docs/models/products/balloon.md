<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Balloon

Sold at the Balloon Barrow.

![Balloon](../../../docs/screenshots/models/balloon.jpg)

## In the game

|                     |                                              |
| ------------------- | -------------------------------------------- |
| Kind                | keepsake                                     |
| Comes from          | [Balloon Barrow](../stalls/balloon-stall.md) |
| First price         | £4                                           |
| Each costs the park | £0.60                                        |

## Model

| File                                            | What it is        | Size  | Triangles, from near to far | Made by                                            |
| ----------------------------------------------- | ----------------- | ----- | --------------------------- | -------------------------------------------------- |
| [`balloon`](../../../public/models/balloon.glb) | What people carry | 62 KB | 5,728, 1,828, 610           | [Code](../../../scripts/models/sources/balloon.ts) |

Its parts, which the game can move or show one at a time:

- `balloon`: `item`, `item-2`, `item-3`, `item-4`, `item-5`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=balloon>.

The numbers come from [its definition](../../../src/simulation/content/stalls/balloon-stall.json).

[Things to buy and win](../README.md#things-to-buy-and-win) · [All models](../README.md)
