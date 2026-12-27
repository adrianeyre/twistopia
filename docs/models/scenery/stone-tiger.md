<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Stone Tiger

A crouching tiger on a carved block. It never moves. Probably.

![Stone Tiger](../../../public/pictures/scenery-stone-tiger.webp)

## In the game

|                |                         |
| -------------- | ----------------------- |
| Goes           | On the ground           |
| Size           | 1 by 1 tile, 2.3 m high |
| Costs to build | £110                    |

## Model

| File                                                    | What it is     | Size   | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ------ | --------------------------- | ------------------------------------------------------ |
| [`stone-tiger`](../../../public/models/stone-tiger.glb) | The whole item | 616 KB | 48,858, 20,120, 1,048       | [Code](../../../scripts/models/sources/stone-tiger.ts) |

Its parts, which the game can move or show one at a time:

- `stone-tiger`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=stone-tiger>.

The numbers come from [its definition](../../../src/simulation/content/scenery/stone-tiger.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
