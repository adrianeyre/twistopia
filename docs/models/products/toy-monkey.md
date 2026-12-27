<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Toy monkey

The prize at the Coconut Shy.

![Toy monkey](../../../docs/screenshots/models/toy-monkey.jpg)

## In the game

|                     |                                         |
| ------------------- | --------------------------------------- |
| Kind                | Prize                                   |
| Comes from          | [Coconut Shy](../stalls/coconut-shy.md) |
| A go costs          | £3.50                                   |
| Each costs the park | £6.50                                   |

## Model

| File                                                  | What it is        | Size   | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | ----------------- | ------ | --------------------------- | ----------------------------------------------------- |
| [`toy-monkey`](../../../public/models/toy-monkey.glb) | What people carry | 108 KB | 8,712, 2,568, 306           | [Code](../../../scripts/models/sources/toy-monkey.ts) |

Its parts, which the game can move or show one at a time:

- `toy-monkey`: `item`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=toy-monkey>.

The numbers come from [its definition](../../../src/simulation/content/stalls/coconut-shy.json).

[Things to buy and win](../README.md#things-to-buy-and-win) · [All models](../README.md)
