<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Moon Wheel

Sit in the curve of a crescent moon and sail past the planets while the big moon sleeps.

![Moon Wheel](../../../public/pictures/ride-moon-wheel.webp)

## In the game

|                    |                                  |
| ------------------ | -------------------------------- |
| Kind               | Ride with the `big-wheel` engine |
| Size               | 8 by 4 tiles, 22.6 m high        |
| Room for           | 30 riders                        |
| One ride takes     | 94 seconds                       |
| Excitement         | 4.7 out of 10                    |
| Intensity          | 2.5 out of 10                    |
| Nausea             | 1.7 out of 10                    |
| Costs to build     | £7,900                           |
| First ticket price | £8                               |
| Research           | £850, after Lantern Wheel        |
| Light after dark   | Reaches 15 m                     |

## Model

| File                                                  | What it is     | Size    | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | -------------- | ------- | --------------------------- | ----------------------------------------------------- |
| [`moon-wheel`](../../../public/models/moon-wheel.glb) | The whole Ride | 1922 KB | 158,088, 69,824, 8,958      | [Code](../../../scripts/models/sources/moon-wheel.ts) |

Its parts, which the game can move or show one at a time:

- `moon-wheel`: `static`, `wheel`, `cabin-0`, `cabin-1`, `cabin-2`, `cabin-3`, `cabin-4`, `gear-0`, `gear-1`, `gear-2`, `gear-3`, `gear-4`, `gear-5`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=moon-wheel>.

The numbers come from [its definition](../../../src/simulation/content/rides/moon-wheel.json).

## More pictures

![Moon Wheel in a park](../../../docs/screenshots/moon-wheel.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
