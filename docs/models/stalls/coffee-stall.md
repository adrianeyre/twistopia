<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Coffee Cup

Hot coffee that wakes tired Visitors up. It sells best in the rain.

![Coffee Cup](../../../public/pictures/stall-coffee-stall.webp)

## In the game

|                    |                                 |
| ------------------ | ------------------------------- |
| Sells              | [Coffee](../products/coffee.md) |
| Size               | 1 by 1 tile, 4.4 m high         |
| Serves somebody in | 4 seconds                       |
| Costs to build     | £600                            |
| Research           | £150, after Drinks Kiosk        |
| Light after dark   | Reaches 6 m                     |

## Model

| File                                                      | What it is      | Size   | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | --------------- | ------ | --------------------------- | ------------------------------------------------------- |
| [`coffee-stall`](../../../public/models/coffee-stall.glb) | The whole Stall | 263 KB | 19,024, 6,842, 1,128        | [Code](../../../scripts/models/sources/coffee-stall.ts) |

Its parts, which the game can move or show one at a time:

- `coffee-stall`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=coffee-stall>.

The numbers come from [its definition](../../../src/simulation/content/stalls/coffee-stall.json).

[Stalls](../README.md#stalls) · [All models](../README.md)
