<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Astronaut Statue

A brave explorer who waves to everybody who walks by.

![Astronaut Statue](../../../public/pictures/scenery-astronaut-statue.webp)

## In the game

|                |                       |
| -------------- | --------------------- |
| Goes           | On the ground         |
| Size           | 1 by 1 tile, 3 m high |
| Costs to build | £110                  |

## Model

| File                                                              | What it is     | Size   | Triangles, from near to far | Made by                                                     |
| ----------------------------------------------------------------- | -------------- | ------ | --------------------------- | ----------------------------------------------------------- |
| [`astronaut-statue`](../../../public/models/astronaut-statue.glb) | The whole item | 276 KB | 17,912, 5,766, 1,118        | [Code](../../../scripts/models/sources/astronaut-statue.ts) |

Its parts, which the game can move or show one at a time:

- `astronaut-statue`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=astronaut-statue>.

The numbers come from [its definition](../../../src/simulation/content/scenery/astronaut-statue.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
