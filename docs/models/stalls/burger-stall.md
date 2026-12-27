<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Burger Bar

Burgers grilled to order.

![Burger Bar](../../../public/pictures/stall-burger-stall.webp)

## In the game

|                    |                                 |
| ------------------ | ------------------------------- |
| Sells              | [Burger](../products/burger.md) |
| Size               | 1 by 1 tile, 4.2 m high         |
| Serves somebody in | 6 seconds                       |
| Costs to build     | £780                            |
| Research           | £300, after Ice Cream Parlour   |
| Light after dark   | Reaches 6 m                     |

## Model

| File                                                      | What it is      | Size   | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | --------------- | ------ | --------------------------- | ------------------------------------------------------- |
| [`burger-stall`](../../../public/models/burger-stall.glb) | The whole Stall | 418 KB | 39,468, 9,468, 778          | [Code](../../../scripts/models/sources/burger-stall.ts) |

Its parts, which the game can move or show one at a time:

- `burger-stall`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=burger-stall>.

The numbers come from [its definition](../../../src/simulation/content/stalls/burger-stall.json).

[Stalls](../README.md#stalls) · [All models](../README.md)
