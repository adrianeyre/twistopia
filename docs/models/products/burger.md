<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Burger

Sold at the Burger Bar.

![Burger](../../../docs/screenshots/models/burger.jpg)

## In the game

|                     |                                         |
| ------------------- | --------------------------------------- |
| Kind                | food                                    |
| Comes from          | [Burger Bar](../stalls/burger-stall.md) |
| First price         | £7                                      |
| Each costs the park | £2                                      |

## Model

| File                                          | What it is        | Size  | Triangles, from near to far | Made by                                           |
| --------------------------------------------- | ----------------- | ----- | --------------------------- | ------------------------------------------------- |
| [`burger`](../../../public/models/burger.glb) | What people carry | 41 KB | 3,848, 648, 348             | [Code](../../../scripts/models/sources/burger.ts) |

Its parts, which the game can move or show one at a time:

- `burger`: `item`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=burger>.

The numbers come from [its definition](../../../src/simulation/content/stalls/burger-stall.json).

[Things to buy and win](../README.md#things-to-buy-and-win) · [All models](../README.md)
