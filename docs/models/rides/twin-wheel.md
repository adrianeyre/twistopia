<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Twin Wheel

Two wheels turn as the wings of a giant butterfly, each lifting flower cups over the meadow.

![Twin Wheel](../../../public/pictures/ride-twin-wheel.webp)

## In the game

|                    |                                  |
| ------------------ | -------------------------------- |
| Kind               | Ride with the `big-wheel` engine |
| Size               | 12 by 4 tiles, 17 m high         |
| Room for           | 64 riders                        |
| One ride takes     | 123 seconds                      |
| Excitement         | 4.9 out of 10                    |
| Intensity          | 2.2 out of 10                    |
| Nausea             | 1.6 out of 10                    |
| Costs to build     | £11,200                          |
| First ticket price | £8.50                            |
| Research           | £1,150, after Balloon Wheel      |
| Light after dark   | Reaches 17 m                     |

## Model

| File                                                  | What it is     | Size    | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | -------------- | ------- | --------------------------- | ----------------------------------------------------- |
| [`twin-wheel`](../../../public/models/twin-wheel.glb) | The whole Ride | 2457 KB | 178,332, 78,696, 10,964     | [Code](../../../scripts/models/sources/twin-wheel.ts) |

Its parts, which the game can move or show one at a time:

- `twin-wheel`: `static`, `wheel`, `cabin-0`, `cabin-1`, `cabin-2`, `cabin-3`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=twin-wheel>.

The numbers come from [its definition](../../../src/simulation/content/rides/twin-wheel.json).

## More pictures

![Twin Wheel in a park](../../../docs/screenshots/twin-wheel.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
