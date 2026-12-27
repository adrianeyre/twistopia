<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Jellyfish Lamp

A glowing jellyfish that drifts above a twist of seaweed.

![Jellyfish Lamp](../../../public/pictures/scenery-jellyfish-lamp.webp)

## In the game

|                  |                         |
| ---------------- | ----------------------- |
| Goes             | On the ground           |
| Size             | 1 by 1 tile, 4.1 m high |
| Costs to build   | £55                     |
| Light after dark | Reaches 9 m             |

## Model

| File                                                          | What it is     | Size   | Triangles, from near to far | Made by                                                   |
| ------------------------------------------------------------- | -------------- | ------ | --------------------------- | --------------------------------------------------------- |
| [`jellyfish-lamp`](../../../public/models/jellyfish-lamp.glb) | The whole item | 140 KB | 9,722, 2,354, 348           | [Code](../../../scripts/models/sources/jellyfish-lamp.ts) |

Its parts, which the game can move or show one at a time:

- `jellyfish-lamp`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=jellyfish-lamp>.

The numbers come from [its definition](../../../src/simulation/content/scenery/jellyfish-lamp.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
