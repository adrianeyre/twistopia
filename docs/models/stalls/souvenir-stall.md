<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Souvenir Chalet

Gifts to take home, in a smart bag.

![Souvenir Chalet](../../../public/pictures/stall-souvenir-stall.webp)

## In the game

|                    |                                             |
| ------------------ | ------------------------------------------- |
| Sells              | [Souvenir bag](../products/souvenir-bag.md) |
| Size               | 1 by 1 tile, 4.6 m high                     |
| Serves somebody in | 8 seconds                                   |
| Costs to build     | £880                                        |
| Research           | £280, after Hat Stand                       |
| Light after dark   | Reaches 6 m                                 |

## Model

| File                                                          | What it is      | Size   | Triangles, from near to far | Made by                                                   |
| ------------------------------------------------------------- | --------------- | ------ | --------------------------- | --------------------------------------------------------- |
| [`souvenir-stall`](../../../public/models/souvenir-stall.glb) | The whole Stall | 554 KB | 38,900, 13,360, 846         | [Code](../../../scripts/models/sources/souvenir-stall.ts) |

Its parts, which the game can move or show one at a time:

- `souvenir-stall`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=souvenir-stall>.

The numbers come from [its definition](../../../src/simulation/content/stalls/souvenir-stall.json).

[Stalls](../README.md#stalls) · [All models](../README.md)
