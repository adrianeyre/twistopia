<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Shooting Gallery

Knock down tin stars and ducks with a cork gun.

![Shooting Gallery](../../../public/pictures/stall-shooting-gallery.webp)

## In the game

|                    |                                           |
| ------------------ | ----------------------------------------- |
| Sells              | [Cuddly bear](../products/cuddly-bear.md) |
| Size               | 1 by 1 tile, 4.4 m high                   |
| Serves somebody in | 11 seconds                                |
| Costs to build     | £840                                      |
| Research           | £260, after Coconut Shy                   |
| Light after dark   | Reaches 6 m                               |

## Model

| File                                                              | What it is      | Size   | Triangles, from near to far | Made by                                                     |
| ----------------------------------------------------------------- | --------------- | ------ | --------------------------- | ----------------------------------------------------------- |
| [`shooting-gallery`](../../../public/models/shooting-gallery.glb) | The whole Stall | 408 KB | 25,744, 10,368, 1,768       | [Code](../../../scripts/models/sources/shooting-gallery.ts) |

Its parts, which the game can move or show one at a time:

- `shooting-gallery`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=shooting-gallery>.

The numbers come from [its definition](../../../src/simulation/content/stalls/shooting-gallery.json).

[Stalls](../README.md#stalls) · [All models](../README.md)
