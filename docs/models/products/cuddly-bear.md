<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Cuddly bear

The prize at the Shooting Gallery.

![Cuddly bear](../../../docs/screenshots/models/cuddly-bear.jpg)

## In the game

|                     |                                                   |
| ------------------- | ------------------------------------------------- |
| Kind                | Prize                                             |
| Comes from          | [Shooting Gallery](../stalls/shooting-gallery.md) |
| A go costs          | £3.50                                             |
| Each costs the park | £7                                                |

## Model

| File                                                    | What it is        | Size  | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | ----------------- | ----- | --------------------------- | ------------------------------------------------------ |
| [`cuddly-bear`](../../../public/models/cuddly-bear.glb) | What people carry | 91 KB | 7,592, 2,248, 332           | [Code](../../../scripts/models/sources/cuddly-bear.ts) |

Its parts, which the game can move or show one at a time:

- `cuddly-bear`: `item`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=cuddly-bear>.

The numbers come from [its definition](../../../src/simulation/content/stalls/shooting-gallery.json).

[Things to buy and win](../README.md#things-to-buy-and-win) · [All models](../README.md)
