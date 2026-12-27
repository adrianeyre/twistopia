<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Coral Arch

A living arch of coral, where clownfish play and a giant clam keeps its pearl.

![Coral Arch](../../../public/pictures/scenery-coral-arch.webp)

## In the game

|                  |                          |
| ---------------- | ------------------------ |
| Goes             | On the ground            |
| Size             | 2 by 2 tiles, 5.4 m high |
| Costs to build   | £300                     |
| Light after dark | Reaches 7 m              |

## Model

| File                                                  | What it is     | Size   | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | -------------- | ------ | --------------------------- | ----------------------------------------------------- |
| [`coral-arch`](../../../public/models/coral-arch.glb) | The whole item | 992 KB | 68,846, 25,424, 2,506       | [Code](../../../scripts/models/sources/coral-arch.ts) |

Its parts, which the game can move or show one at a time:

- `coral-arch`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=coral-arch>.

The numbers come from [its definition](../../../src/simulation/content/scenery/coral-arch.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
