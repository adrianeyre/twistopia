<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Mole Mallet

Six moles, one mallet and very little time. The moles usually win.

![Mole Mallet](../../../public/pictures/stall-mole-mallet.webp)

## In the game

|                    |                                           |
| ------------------ | ----------------------------------------- |
| Sells              | [Cuddly mole](../products/cuddly-mole.md) |
| Size               | 1 by 1 tile, 4.6 m high                   |
| Serves somebody in | 10 seconds                                |
| Costs to build     | £800                                      |
| Research           | £150, after Hook-a-Duck                   |
| Light after dark   | Reaches 6 m                               |

## Model

| File                                                    | What it is      | Size   | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | --------------- | ------ | --------------------------- | ------------------------------------------------------ |
| [`mole-mallet`](../../../public/models/mole-mallet.glb) | The whole Stall | 598 KB | 41,203, 23,902, 933         | [Code](../../../scripts/models/sources/mole-mallet.ts) |

Its parts, which the game can move or show one at a time:

- `mole-mallet`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=mole-mallet>.

The numbers come from [its definition](../../../src/simulation/content/stalls/mole-mallet.json).

[Stalls](../README.md#stalls) · [All models](../README.md)
