<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Hook-a-Duck

Fish out a floating duck, and sometimes win a cuddly one.

![Hook-a-Duck](../../../public/pictures/stall-hook-a-duck.webp)

## In the game

|                    |                                           |
| ------------------ | ----------------------------------------- |
| Sells              | [Cuddly duck](../products/cuddly-duck.md) |
| Size               | 1 by 1 tile, 4.7 m high                   |
| Serves somebody in | 9 seconds                                 |
| Costs to build     | £720                                      |
| Research           | £180, after Drinks Kiosk                  |
| Light after dark   | Reaches 6 m                               |

## Model

| File                                                    | What it is      | Size   | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | --------------- | ------ | --------------------------- | ------------------------------------------------------ |
| [`hook-a-duck`](../../../public/models/hook-a-duck.glb) | The whole Stall | 732 KB | 61,832, 18,988, 1,534       | [Code](../../../scripts/models/sources/hook-a-duck.ts) |

Its parts, which the game can move or show one at a time:

- `hook-a-duck`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=hook-a-duck>.

The numbers come from [its definition](../../../src/simulation/content/stalls/hook-a-duck.json).

[Stalls](../README.md#stalls) · [All models](../README.md)
