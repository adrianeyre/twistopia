<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Moon Crater

Something fell from the sky, and it is still warm.

![Moon Crater](../../../public/pictures/scenery-moon-crater.webp)

## In the game

|                |                         |
| -------------- | ----------------------- |
| Goes           | On the ground           |
| Size           | 1 by 1 tile, 2.2 m high |
| Costs to build | £70                     |

## Model

| File                                                    | What it is     | Size   | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ------ | --------------------------- | ------------------------------------------------------ |
| [`moon-crater`](../../../public/models/moon-crater.glb) | The whole item | 147 KB | 4,436, 1,616, 236           | [Code](../../../scripts/models/sources/moon-crater.ts) |

Its parts, which the game can move or show one at a time:

- `moon-crater`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=moon-crater>.

The numbers come from [its definition](../../../src/simulation/content/scenery/moon-crater.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
