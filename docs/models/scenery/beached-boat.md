<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Beached Boat

An old rowing boat, pulled up on the sand with its oars.

![Beached Boat](../../../public/pictures/scenery-beached-boat.webp)

## In the game

|                |                          |
| -------------- | ------------------------ |
| Goes           | On the ground            |
| Size           | 2 by 1 tiles, 1.3 m high |
| Costs to build | £95                      |

## Model

| File                                                      | What it is     | Size   | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | -------------- | ------ | --------------------------- | ------------------------------------------------------- |
| [`beached-boat`](../../../public/models/beached-boat.glb) | The whole item | 184 KB | 11,988, 4,094, 474          | [Code](../../../scripts/models/sources/beached-boat.ts) |

Its parts, which the game can move or show one at a time:

- `beached-boat`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=beached-boat>.

The numbers come from [its definition](../../../src/simulation/content/scenery/beached-boat.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
