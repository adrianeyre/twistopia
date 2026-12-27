<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Mini Wheel

A little wheel of toadstools round a smiling sunflower, just right for children.

![Mini Wheel](../../../public/pictures/ride-mini-wheel.webp)

## In the game

|                    |                                  |
| ------------------ | -------------------------------- |
| Kind               | Ride with the `big-wheel` engine |
| Size               | 4 by 3 tiles, 9.3 m high         |
| Room for           | 12 riders                        |
| One ride takes     | 43 seconds                       |
| Excitement         | 2.4 out of 10                    |
| Intensity          | 0.9 out of 10                    |
| Nausea             | 0.8 out of 10                    |
| Costs to build     | £1,800                           |
| First ticket price | £4                               |
| Research           | £250, after Gallopers            |
| Light after dark   | Reaches 8 m                      |

## Model

| File                                                  | What it is     | Size    | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | -------------- | ------- | --------------------------- | ----------------------------------------------------- |
| [`mini-wheel`](../../../public/models/mini-wheel.glb) | The whole Ride | 2002 KB | 168,872, 60,784, 7,192      | [Code](../../../scripts/models/sources/mini-wheel.ts) |

Its parts, which the game can move or show one at a time:

- `mini-wheel`: `static`, `wheel`, `cabin-0`, `cabin-1`, `cabin-2`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=mini-wheel>.

The numbers come from [its definition](../../../src/simulation/content/rides/mini-wheel.json).

## More pictures

![Mini Wheel in a park](../../../docs/screenshots/mini-wheel.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
