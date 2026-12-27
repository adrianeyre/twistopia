<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Slush Igloo

Icy fruit slush for hot days. Hardly anybody wants one in the rain.

![Slush Igloo](../../../public/pictures/stall-slush-stall.webp)

## In the game

|                    |                               |
| ------------------ | ----------------------------- |
| Sells              | [Slush](../products/slush.md) |
| Size               | 1 by 1 tile, 3.6 m high       |
| Serves somebody in | 3 seconds                     |
| Costs to build     | £600                          |
| Research           | £170, after Drinks Kiosk      |
| Light after dark   | Reaches 6 m                   |

## Model

| File                                                    | What it is      | Size   | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | --------------- | ------ | --------------------------- | ------------------------------------------------------ |
| [`slush-stall`](../../../public/models/slush-stall.glb) | The whole Stall | 530 KB | 45,172, 12,152, 1,182       | [Code](../../../scripts/models/sources/slush-stall.ts) |

Its parts, which the game can move or show one at a time:

- `slush-stall`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=slush-stall>.

The numbers come from [its definition](../../../src/simulation/content/stalls/slush-stall.json).

[Stalls](../README.md#stalls) · [All models](../README.md)
