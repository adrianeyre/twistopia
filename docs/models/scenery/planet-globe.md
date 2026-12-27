<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Planet Globe

A striped planet with brass rings and one small moon.

![Planet Globe](../../../public/pictures/scenery-planet-globe.webp)

## In the game

|                |                       |
| -------------- | --------------------- |
| Goes           | On the ground         |
| Size           | 1 by 1 tile, 3 m high |
| Costs to build | £80                   |

## Model

| File                                                      | What it is     | Size   | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | -------------- | ------ | --------------------------- | ------------------------------------------------------- |
| [`planet-globe`](../../../public/models/planet-globe.glb) | The whole item | 165 KB | 11,296, 4,746, 1,386        | [Code](../../../scripts/models/sources/planet-globe.ts) |

Its parts, which the game can move or show one at a time:

- `planet-globe`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=planet-globe>.

The numbers come from [its definition](../../../src/simulation/content/scenery/planet-globe.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
