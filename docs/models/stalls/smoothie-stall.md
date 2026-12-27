<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Smoothie Pineapple

Thick fruit smoothies from inside a pineapple. They are food and drink in one.

![Smoothie Pineapple](../../../public/pictures/stall-smoothie-stall.webp)

## In the game

|                    |                                     |
| ------------------ | ----------------------------------- |
| Sells              | [Smoothie](../products/smoothie.md) |
| Size               | 1 by 1 tile, 4.8 m high             |
| Serves somebody in | 5 seconds                           |
| Costs to build     | £740                                |
| Research           | £140, after Slush Igloo             |
| Light after dark   | Reaches 6 m                         |

## Model

| File                                                          | What it is      | Size   | Triangles, from near to far | Made by                                                   |
| ------------------------------------------------------------- | --------------- | ------ | --------------------------- | --------------------------------------------------------- |
| [`smoothie-stall`](../../../public/models/smoothie-stall.glb) | The whole Stall | 322 KB | 16,862, 5,622, 666          | [Code](../../../scripts/models/sources/smoothie-stall.ts) |

Its parts, which the game can move or show one at a time:

- `smoothie-stall`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=smoothie-stall>.

The numbers come from [its definition](../../../src/simulation/content/stalls/smoothie-stall.json).

[Stalls](../README.md#stalls) · [All models](../README.md)
