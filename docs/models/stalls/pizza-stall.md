<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Pizza Oven

Slices from a wood-fired oven. One of them fills almost anybody up.

![Pizza Oven](../../../public/pictures/stall-pizza-stall.webp)

## In the game

|                    |                                           |
| ------------------ | ----------------------------------------- |
| Sells              | [Pizza slice](../products/pizza-slice.md) |
| Size               | 1 by 1 tile, 4.6 m high                   |
| Serves somebody in | 7 seconds                                 |
| Costs to build     | £920                                      |
| Research           | £240, after Burger Bar                    |
| Light after dark   | Reaches 6 m                               |

## Model

| File                                                    | What it is      | Size   | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | --------------- | ------ | --------------------------- | ------------------------------------------------------ |
| [`pizza-stall`](../../../public/models/pizza-stall.glb) | The whole Stall | 355 KB | 18,270, 5,933, 745          | [Code](../../../scripts/models/sources/pizza-stall.ts) |

Its parts, which the game can move or show one at a time:

- `pizza-stall`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=pizza-stall>.

The numbers come from [its definition](../../../src/simulation/content/stalls/pizza-stall.json).

[Stalls](../README.md#stalls) · [All models](../README.md)
