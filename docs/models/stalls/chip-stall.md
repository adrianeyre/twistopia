<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Chip Van

Hot, salty chips from an old van. They make people thirsty.

![Chip Van](../../../public/pictures/stall-chip-stall.webp)

## In the game

|                    |                               |
| ------------------ | ----------------------------- |
| Sells              | [Chips](../products/chips.md) |
| Size               | 1 by 1 tile, 4.4 m high       |
| Serves somebody in | 5 seconds                     |
| Costs to build     | £700                          |
| Research           | £220, after Burger Bar        |
| Light after dark   | Reaches 6 m                   |

## Model

| File                                                  | What it is      | Size   | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | --------------- | ------ | --------------------------- | ----------------------------------------------------- |
| [`chip-stall`](../../../public/models/chip-stall.glb) | The whole Stall | 350 KB | 26,268, 6,284, 708          | [Code](../../../scripts/models/sources/chip-stall.ts) |

Its parts, which the game can move or show one at a time:

- `chip-stall`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=chip-stall>.

The numbers come from [its definition](../../../src/simulation/content/stalls/chip-stall.json).

[Stalls](../README.md#stalls) · [All models](../README.md)
