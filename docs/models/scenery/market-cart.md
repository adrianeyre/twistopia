<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Market Cart

Fruit, bread and cabbages under a striped awning.

![Market Cart](../../../public/pictures/scenery-market-cart.webp)

## In the game

|                |                          |
| -------------- | ------------------------ |
| Goes           | On the ground            |
| Size           | 2 by 1 tiles, 2.8 m high |
| Costs to build | £95                      |

## Model

| File                                                    | What it is     | Size   | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ------ | --------------------------- | ------------------------------------------------------ |
| [`market-cart`](../../../public/models/market-cart.glb) | The whole item | 380 KB | 27,804, 9,864, 1,956        | [Code](../../../scripts/models/sources/market-cart.ts) |

Its parts, which the game can move or show one at a time:

- `market-cart`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=market-cart>.

The numbers come from [its definition](../../../src/simulation/content/scenery/market-cart.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
