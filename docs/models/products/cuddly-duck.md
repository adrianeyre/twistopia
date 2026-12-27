<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Cuddly duck

The prize at the Hook-a-Duck.

![Cuddly duck](../../../docs/screenshots/models/cuddly-duck.jpg)

## In the game

|                     |                                         |
| ------------------- | --------------------------------------- |
| Kind                | Prize                                   |
| Comes from          | [Hook-a-Duck](../stalls/hook-a-duck.md) |
| A go costs          | £3                                      |
| Each costs the park | £5                                      |

## Model

| File                                                    | What it is        | Size  | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | ----------------- | ----- | --------------------------- | ------------------------------------------------------ |
| [`cuddly-duck`](../../../public/models/cuddly-duck.glb) | What people carry | 95 KB | 7,984, 2,308, 382           | [Code](../../../scripts/models/sources/cuddly-duck.ts) |

Its parts, which the game can move or show one at a time:

- `cuddly-duck`: `item`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=cuddly-duck>.

The numbers come from [its definition](../../../src/simulation/content/stalls/hook-a-duck.json).

[Things to buy and win](../README.md#things-to-buy-and-win) · [All models](../README.md)
