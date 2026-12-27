<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Coconut Shy

Throw a ball at the coconuts. They are harder to knock off than they look.

![Coconut Shy](../../../public/pictures/stall-coconut-shy.webp)

## In the game

|                    |                                         |
| ------------------ | --------------------------------------- |
| Sells              | [Toy monkey](../products/toy-monkey.md) |
| Size               | 1 by 1 tile, 4.3 m high                 |
| Serves somebody in | 10 seconds                              |
| Costs to build     | £760                                    |
| Research           | £240, after Hook-a-Duck                 |
| Light after dark   | Reaches 6 m                             |

## Model

| File                                                    | What it is      | Size   | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | --------------- | ------ | --------------------------- | ------------------------------------------------------ |
| [`coconut-shy`](../../../public/models/coconut-shy.glb) | The whole Stall | 403 KB | 30,712, 9,852, 1,386        | [Code](../../../scripts/models/sources/coconut-shy.ts) |

Its parts, which the game can move or show one at a time:

- `coconut-shy`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=coconut-shy>.

The numbers come from [its definition](../../../src/simulation/content/stalls/coconut-shy.json).

[Stalls](../README.md#stalls) · [All models](../README.md)
