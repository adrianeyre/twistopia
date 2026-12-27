<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Ghost Manor

Doom buggies crash through the doors of a haunted house. Somebody is still at home.

![Ghost Manor](../../../public/pictures/ride-ghost-manor.webp)

## In the game

|                    |                                  |
| ------------------ | -------------------------------- |
| Kind               | Ride with the `dark-ride` engine |
| Size               | 7 by 6 tiles, 12 m high          |
| Room for           | 24 riders                        |
| One ride takes     | 65 seconds                       |
| Excitement         | 5.2 out of 10                    |
| Intensity          | 3.9 out of 10                    |
| Nausea             | 1.4 out of 10                    |
| Costs to build     | £8,200                           |
| First ticket price | £8                               |
| Research           | £900, after Helter Skelter       |
| Light after dark   | Reaches 12 m                     |

## Model

| File                                                    | What it is     | Size    | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------ |
| [`ghost-manor`](../../../public/models/ghost-manor.glb) | The whole Ride | 3285 KB | 194,256, 91,054, 16,290     | [Code](../../../scripts/models/sources/ghost-manor.ts) |

Its parts, which the game can move or show one at a time:

- `ghost-manor`: `static`, `inside`, `car`, `door-left`, `door-right`, `inside-pendulum`, `inside-axe`, `inside-wardrobe-left`, `inside-wardrobe-right`, `inside-spirit`, `inside-book`, `inside-chair`, `inside-candles`, `inside-couple`, `inside-chandelier`, `inside-cook`, `inside-ladle`, `inside-bubble`, `inside-saucepan-lid`, `inside-pumpkin`, `inside-phantom`, `inside-eyes`, `inside-coffin-lid`, `inside-skeleton`, `inside-hand`, `inside-wisp`, `inside-spider`, `inside-spiderling`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=ghost-manor>.

The numbers come from [its definition](../../../src/simulation/content/rides/ghost-manor.json).

## More pictures

![Ghost Manor in a park](../../../docs/screenshots/ghost-manor.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
