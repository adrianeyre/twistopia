<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Wagon-Wheel Fence

Rough rails with half a wagon wheel in every length.

![Wagon-Wheel Fence](../../../public/pictures/scenery-wagon-fence.webp)

## In the game

|                |                          |
| -------------- | ------------------------ |
| Goes           | Along the side of a tile |
| Size           | 1 by 1 tile, 1.2 m high  |
| Costs to build | £13                      |

## Model

| File                                                    | What it is     | Size  | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ----- | --------------------------- | ------------------------------------------------------ |
| [`wagon-fence`](../../../public/models/wagon-fence.glb) | The whole item | 59 KB | 3,688, 1,324, 100           | [Code](../../../scripts/models/sources/wagon-fence.ts) |

Its parts, which the game can move or show one at a time:

- `wagon-fence`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=wagon-fence>.

The numbers come from [its definition](../../../src/simulation/content/scenery/wagon-fence.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
