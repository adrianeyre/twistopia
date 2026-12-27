<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Smoothie

Sold at the Smoothie Pineapple.

![Smoothie](../../../docs/screenshots/models/smoothie.jpg)

## In the game

|                     |                                                   |
| ------------------- | ------------------------------------------------- |
| Kind                | drink                                             |
| Comes from          | [Smoothie Pineapple](../stalls/smoothie-stall.md) |
| First price         | £4.60                                             |
| Each costs the park | £1.10                                             |

## Model

| File                                              | What it is        | Size  | Triangles, from near to far | Made by                                             |
| ------------------------------------------------- | ----------------- | ----- | --------------------------- | --------------------------------------------------- |
| [`smoothie`](../../../public/models/smoothie.glb) | What people carry | 27 KB | 932, 460, 200               | [Code](../../../scripts/models/sources/smoothie.ts) |

Its parts, which the game can move or show one at a time:

- `smoothie`: `item`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=smoothie>.

The numbers come from [its definition](../../../src/simulation/content/stalls/smoothie-stall.json).

[Things to buy and win](../README.md#things-to-buy-and-win) · [All models](../README.md)
