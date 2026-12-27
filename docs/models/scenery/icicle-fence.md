<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Icicle Fence

Clear blue spikes of ice under a thick cap of snow.

![Icicle Fence](../../../public/pictures/scenery-icicle-fence.webp)

## In the game

|                |                          |
| -------------- | ------------------------ |
| Goes           | Along the side of a tile |
| Size           | 1 by 1 tile, 1.2 m high  |
| Costs to build | £14                      |

## Model

| File                                                      | What it is     | Size   | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | -------------- | ------ | --------------------------- | ------------------------------------------------------- |
| [`icicle-fence`](../../../public/models/icicle-fence.glb) | The whole item | 135 KB | 8,178, 3,214, 60            | [Code](../../../scripts/models/sources/icicle-fence.ts) |

Its parts, which the game can move or show one at a time:

- `icicle-fence`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=icicle-fence>.

The numbers come from [its definition](../../../src/simulation/content/scenery/icicle-fence.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
