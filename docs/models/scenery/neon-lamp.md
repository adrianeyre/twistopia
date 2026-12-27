<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Neon Lamp

A black post that bends into a ring of pink and blue light.

![Neon Lamp](../../../public/pictures/scenery-neon-lamp.webp)

## In the game

|                  |                         |
| ---------------- | ----------------------- |
| Goes             | On the ground           |
| Size             | 1 by 1 tile, 4.4 m high |
| Costs to build   | £55                     |
| Light after dark | Reaches 10 m            |

## Model

| File                                                | What it is     | Size  | Triangles, from near to far | Made by                                              |
| --------------------------------------------------- | -------------- | ----- | --------------------------- | ---------------------------------------------------- |
| [`neon-lamp`](../../../public/models/neon-lamp.glb) | The whole item | 38 KB | 2,112, 924, 228             | [Code](../../../scripts/models/sources/neon-lamp.ts) |

Its parts, which the game can move or show one at a time:

- `neon-lamp`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=neon-lamp>.

The numbers come from [its definition](../../../src/simulation/content/scenery/neon-lamp.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
