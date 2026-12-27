<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Candyfloss Cart

Spun sugar that fills nobody up, but cheers everybody up.

![Candyfloss Cart](../../../public/pictures/stall-candyfloss-stall.webp)

## In the game

|                    |                                         |
| ------------------ | --------------------------------------- |
| Sells              | [Candyfloss](../products/candyfloss.md) |
| Size               | 1 by 1 tile, 4.6 m high                 |
| Serves somebody in | 5 seconds                               |
| Costs to build     | £520                                    |
| Research           | £140, after Ice Cream Parlour           |
| Light after dark   | Reaches 6 m                             |

## Model

| File                                                              | What it is      | Size   | Triangles, from near to far | Made by                                                     |
| ----------------------------------------------------------------- | --------------- | ------ | --------------------------- | ----------------------------------------------------------- |
| [`candyfloss-stall`](../../../public/models/candyfloss-stall.glb) | The whole Stall | 491 KB | 40,492, 10,000, 2,492       | [Code](../../../scripts/models/sources/candyfloss-stall.ts) |

Its parts, which the game can move or show one at a time:

- `candyfloss-stall`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=candyfloss-stall>.

The numbers come from [its definition](../../../src/simulation/content/stalls/candyfloss-stall.json).

[Stalls](../README.md#stalls) · [All models](../README.md)
