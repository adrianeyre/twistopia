<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Coffee

Sold at the Coffee Cup.

![Coffee](../../../docs/screenshots/models/coffee.jpg)

## In the game

|                     |                                         |
| ------------------- | --------------------------------------- |
| Kind                | drink                                   |
| Comes from          | [Coffee Cup](../stalls/coffee-stall.md) |
| First price         | £3.80                                   |
| Each costs the park | £0.70                                   |

## Model

| File                                          | What it is        | Size  | Triangles, from near to far | Made by                                           |
| --------------------------------------------- | ----------------- | ----- | --------------------------- | ------------------------------------------------- |
| [`coffee`](../../../public/models/coffee.glb) | What people carry | 23 KB | 1,296, 428, 144             | [Code](../../../scripts/models/sources/coffee.ts) |

Its parts, which the game can move or show one at a time:

- `coffee`: `item`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=coffee>.

The numbers come from [its definition](../../../src/simulation/content/stalls/coffee-stall.json).

[Things to buy and win](../README.md#things-to-buy-and-win) · [All models](../README.md)
