<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Mint Teapot

Peppermint tea that settles the stomach after a wild Ride.

![Mint Teapot](../../../public/pictures/stall-tea-stall.webp)

## In the game

|                    |                                     |
| ------------------ | ----------------------------------- |
| Sells              | [Mint tea](../products/mint-tea.md) |
| Size               | 1 by 1 tile, 3.8 m high             |
| Serves somebody in | 4 seconds                           |
| Costs to build     | £580                                |
| Research           | £120, after Coffee Cup              |
| Light after dark   | Reaches 6 m                         |

## Model

| File                                                | What it is      | Size   | Triangles, from near to far | Made by                                              |
| --------------------------------------------------- | --------------- | ------ | --------------------------- | ---------------------------------------------------- |
| [`tea-stall`](../../../public/models/tea-stall.glb) | The whole Stall | 390 KB | 31,640, 10,254, 956         | [Code](../../../scripts/models/sources/tea-stall.ts) |

Its parts, which the game can move or show one at a time:

- `tea-stall`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=tea-stall>.

The numbers come from [its definition](../../../src/simulation/content/stalls/tea-stall.json).

[Stalls](../README.md#stalls) · [All models](../README.md)
