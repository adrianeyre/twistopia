<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Knight Statue

A knight in full armour, who has leaned on his sword for ages.

![Knight Statue](../../../public/pictures/scenery-knight-statue.webp)

## In the game

|                |                         |
| -------------- | ----------------------- |
| Goes           | On the ground           |
| Size           | 1 by 1 tile, 3.3 m high |
| Costs to build | £110                    |

## Model

| File                                                        | What it is     | Size   | Triangles, from near to far | Made by                                                  |
| ----------------------------------------------------------- | -------------- | ------ | --------------------------- | -------------------------------------------------------- |
| [`knight-statue`](../../../public/models/knight-statue.glb) | The whole item | 235 KB | 18,284, 5,504, 2,136        | [Code](../../../scripts/models/sources/knight-statue.ts) |

Its parts, which the game can move or show one at a time:

- `knight-statue`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=knight-statue>.

The numbers come from [its definition](../../../src/simulation/content/scenery/knight-statue.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
