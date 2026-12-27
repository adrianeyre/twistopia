<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Crow's Nest

A tall mast with a lookout, a torn sail and a pirate flag.

![Crow's Nest](../../../public/pictures/scenery-crows-nest.webp)

## In the game

|                |                         |
| -------------- | ----------------------- |
| Goes           | On the ground           |
| Size           | 1 by 1 tile, 8.6 m high |
| Costs to build | £140                    |

## Model

| File                                                  | What it is     | Size   | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | -------------- | ------ | --------------------------- | ----------------------------------------------------- |
| [`crows-nest`](../../../public/models/crows-nest.glb) | The whole item | 140 KB | 7,274, 4,218, 588           | [Code](../../../scripts/models/sources/crows-nest.ts) |

Its parts, which the game can move or show one at a time:

- `crows-nest`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=crows-nest>.

The numbers come from [its definition](../../../src/simulation/content/scenery/crows-nest.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
