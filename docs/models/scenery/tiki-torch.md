<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Tiki Torch

A carved post with a bowl of fire on its head.

![Tiki Torch](../../../public/pictures/scenery-tiki-torch.webp)

## In the game

|                  |                         |
| ---------------- | ----------------------- |
| Goes             | On the ground           |
| Size             | 1 by 1 tile, 3.4 m high |
| Costs to build   | £48                     |
| Light after dark | Reaches 9 m             |

## Model

| File                                                  | What it is     | Size   | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | -------------- | ------ | --------------------------- | ----------------------------------------------------- |
| [`tiki-torch`](../../../public/models/tiki-torch.glb) | The whole item | 183 KB | 13,406, 5,832, 536          | [Code](../../../scripts/models/sources/tiki-torch.ts) |

Its parts, which the game can move or show one at a time:

- `tiki-torch`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=tiki-torch>.

The numbers come from [its definition](../../../src/simulation/content/scenery/tiki-torch.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
