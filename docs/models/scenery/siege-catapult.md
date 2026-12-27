<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Siege Catapult

Loaded, wound up and pointing at nobody in particular.

![Siege Catapult](../../../public/pictures/scenery-siege-catapult.webp)

## In the game

|                |                         |
| -------------- | ----------------------- |
| Goes           | On the ground           |
| Size           | 1 by 1 tile, 2.1 m high |
| Costs to build | £95                     |

## Model

| File                                                          | What it is     | Size   | Triangles, from near to far | Made by                                                   |
| ------------------------------------------------------------- | -------------- | ------ | --------------------------- | --------------------------------------------------------- |
| [`siege-catapult`](../../../public/models/siege-catapult.glb) | The whole item | 244 KB | 17,002, 6,002, 1,934        | [Code](../../../scripts/models/sources/siege-catapult.ts) |

Its parts, which the game can move or show one at a time:

- `siege-catapult`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=siege-catapult>.

The numbers come from [its definition](../../../src/simulation/content/scenery/siege-catapult.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
