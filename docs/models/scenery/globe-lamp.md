<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Globe Lamp

Three glass globes on an iron post.

![Globe Lamp](../../../public/pictures/scenery-globe-lamp.webp)

## In the game

|                  |                         |
| ---------------- | ----------------------- |
| Goes             | On the ground           |
| Size             | 1 by 1 tile, 3.9 m high |
| Costs to build   | £65                     |
| Light after dark | Reaches 10 m            |

## Model

| File                                                  | What it is     | Size  | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | -------------- | ----- | --------------------------- | ----------------------------------------------------- |
| [`globe-lamp`](../../../public/models/globe-lamp.glb) | The whole item | 92 KB | 7,544, 3,216, 150           | [Code](../../../scripts/models/sources/globe-lamp.ts) |

Its parts, which the game can move or show one at a time:

- `globe-lamp`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=globe-lamp>.

The numbers come from [its definition](../../../src/simulation/content/scenery/globe-lamp.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
