<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Ice cream

Sold at the Ice Cream Parlour.

![Ice cream](../../../docs/screenshots/models/ice-cream.jpg)

## In the game

|                     |                                                   |
| ------------------- | ------------------------------------------------- |
| Kind                | food                                              |
| Comes from          | [Ice Cream Parlour](../stalls/ice-cream-stall.md) |
| First price         | £4                                                |
| Each costs the park | £0.80                                             |

## Model

| File                                                | What it is        | Size  | Triangles, from near to far | Made by                                              |
| --------------------------------------------------- | ----------------- | ----- | --------------------------- | ---------------------------------------------------- |
| [`ice-cream`](../../../public/models/ice-cream.glb) | What people carry | 41 KB | 3,640, 672, 356             | [Code](../../../scripts/models/sources/ice-cream.ts) |

Its parts, which the game can move or show one at a time:

- `ice-cream`: `item`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=ice-cream>.

The numbers come from [its definition](../../../src/simulation/content/stalls/ice-cream-stall.json).

[Things to buy and win](../README.md#things-to-buy-and-win) · [All models](../README.md)
