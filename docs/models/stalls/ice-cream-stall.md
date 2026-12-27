<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Ice Cream Parlour

Whipped ice cream in a crisp cone.

![Ice Cream Parlour](../../../public/pictures/stall-ice-cream-stall.webp)

## In the game

|                    |                                       |
| ------------------ | ------------------------------------- |
| Sells              | [Ice cream](../products/ice-cream.md) |
| Size               | 1 by 1 tile, 4.2 m high               |
| Serves somebody in | 4 seconds                             |
| Costs to build     | £620                                  |
| Research           | Unlocked from the start               |
| Light after dark   | Reaches 6 m                           |

## Model

| File                                                            | What it is      | Size   | Triangles, from near to far | Made by                                                    |
| --------------------------------------------------------------- | --------------- | ------ | --------------------------- | ---------------------------------------------------------- |
| [`ice-cream-stall`](../../../public/models/ice-cream-stall.glb) | The whole Stall | 430 KB | 40,976, 10,424, 786         | [Code](../../../scripts/models/sources/ice-cream-stall.ts) |

Its parts, which the game can move or show one at a time:

- `ice-cream-stall`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=ice-cream-stall>.

The numbers come from [its definition](../../../src/simulation/content/stalls/ice-cream-stall.json).

[Stalls](../README.md#stalls) · [All models](../README.md)
