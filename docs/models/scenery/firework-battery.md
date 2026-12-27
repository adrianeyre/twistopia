<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Firework Battery

Rows of tubes full of rockets. Every night they light up the sky for everybody nearby.

![Firework Battery](../../../public/pictures/scenery-firework-battery.webp)

## In the game

|                |                          |
| -------------- | ------------------------ |
| Goes           | On the ground            |
| Size           | 2 by 2 tiles, 2.4 m high |
| Costs to build | £1,800                   |

## Model

| File                                                              | What it is     | Size   | Triangles, from near to far | Made by                                                     |
| ----------------------------------------------------------------- | -------------- | ------ | --------------------------- | ----------------------------------------------------------- |
| [`firework-battery`](../../../public/models/firework-battery.glb) | The whole item | 416 KB | 26,696, 11,620, 2,492       | [Code](../../../scripts/models/sources/firework-battery.ts) |

Its parts, which the game can move or show one at a time:

- `firework-battery`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=firework-battery>.

The numbers come from [its definition](../../../src/simulation/content/scenery/firework-battery.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
