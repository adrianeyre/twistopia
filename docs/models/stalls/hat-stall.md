<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Hat Stand

Silly hats and smart hats, which people wear for the rest of the day.

![Hat Stand](../../../public/pictures/stall-hat-stall.webp)

## In the game

|                    |                            |
| ------------------ | -------------------------- |
| Sells              | [Hat](../products/hat.md)  |
| Size               | 1 by 1 tile, 4 m high      |
| Serves somebody in | 6 seconds                  |
| Costs to build     | £640                       |
| Research           | £200, after Balloon Barrow |
| Light after dark   | Reaches 6 m                |

## Model

| File                                                | What it is      | Size   | Triangles, from near to far | Made by                                              |
| --------------------------------------------------- | --------------- | ------ | --------------------------- | ---------------------------------------------------- |
| [`hat-stall`](../../../public/models/hat-stall.glb) | The whole Stall | 381 KB | 31,498, 9,612, 712          | [Code](../../../scripts/models/sources/hat-stall.ts) |

Its parts, which the game can move or show one at a time:

- `hat-stall`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=hat-stall>.

The numbers come from [its definition](../../../src/simulation/content/stalls/hat-stall.json).

[Stalls](../README.md#stalls) · [All models](../README.md)
