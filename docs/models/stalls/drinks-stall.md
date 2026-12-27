<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Drinks Kiosk

Cold drinks with a stripy straw.

![Drinks Kiosk](../../../public/pictures/stall-drinks-stall.webp)

## In the game

|                    |                               |
| ------------------ | ----------------------------- |
| Sells              | [Drink](../products/drink.md) |
| Size               | 1 by 1 tile, 4.2 m high       |
| Serves somebody in | 3 seconds                     |
| Costs to build     | £540                          |
| Research           | Unlocked from the start       |
| Light after dark   | Reaches 6 m                   |

## Model

| File                                                      | What it is      | Size   | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | --------------- | ------ | --------------------------- | ------------------------------------------------------- |
| [`drinks-stall`](../../../public/models/drinks-stall.glb) | The whole Stall | 472 KB | 42,856, 11,912, 542         | [Code](../../../scripts/models/sources/drinks-stall.ts) |

Its parts, which the game can move or show one at a time:

- `drinks-stall`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=drinks-stall>.

The numbers come from [its definition](../../../src/simulation/content/stalls/drinks-stall.json).

[Stalls](../README.md#stalls) · [All models](../README.md)
