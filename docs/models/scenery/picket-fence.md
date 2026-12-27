<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Picket Fence

A white wooden fence for the edge of a path.

![Picket Fence](../../../public/pictures/scenery-picket-fence.webp)

## In the game

|                |                          |
| -------------- | ------------------------ |
| Goes           | Along the side of a tile |
| Size           | 1 by 1 tile, 1 m high    |
| Costs to build | £8                       |

## Model

| File                                                      | What it is     | Size  | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | -------------- | ----- | --------------------------- | ------------------------------------------------------- |
| [`picket-fence`](../../../public/models/picket-fence.glb) | The whole item | 51 KB | 1,768, 840, 144             | [Code](../../../scripts/models/sources/picket-fence.ts) |

Its parts, which the game can move or show one at a time:

- `picket-fence`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=picket-fence>.

The numbers come from [its definition](../../../src/simulation/content/scenery/picket-fence.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
