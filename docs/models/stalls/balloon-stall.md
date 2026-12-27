<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Balloon Barrow

Bright balloons on strings, which can be seen all over the park.

![Balloon Barrow](../../../public/pictures/stall-balloon-stall.webp)

## In the game

|                    |                                   |
| ------------------ | --------------------------------- |
| Sells              | [Balloon](../products/balloon.md) |
| Size               | 1 by 1 tile, 4.5 m high           |
| Serves somebody in | 4 seconds                         |
| Costs to build     | £420                              |
| Research           | £120, after Ice Cream Parlour     |
| Light after dark   | Reaches 6 m                       |

## Model

| File                                                        | What it is      | Size   | Triangles, from near to far | Made by                                                  |
| ----------------------------------------------------------- | --------------- | ------ | --------------------------- | -------------------------------------------------------- |
| [`balloon-stall`](../../../public/models/balloon-stall.glb) | The whole Stall | 469 KB | 40,052, 12,860, 2,186       | [Code](../../../scripts/models/sources/balloon-stall.ts) |

Its parts, which the game can move or show one at a time:

- `balloon-stall`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=balloon-stall>.

The numbers come from [its definition](../../../src/simulation/content/stalls/balloon-stall.json).

[Stalls](../README.md#stalls) · [All models](../README.md)
