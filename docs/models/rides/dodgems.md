<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Dodgems

Drive your own car, and bump everybody else's.

![Dodgems](../../../public/pictures/ride-dodgems.webp)

## In the game

|                    |                                |
| ------------------ | ------------------------------ |
| Kind               | Ride with the `driving` engine |
| Size               | 8 by 6 tiles, 8 m high         |
| Room for           | 24 riders                      |
| One ride takes     | 75 seconds                     |
| Excitement         | 4.8 out of 10                  |
| Intensity          | 3.6 out of 10                  |
| Nausea             | 1.8 out of 10                  |
| Costs to build     | £5,600                         |
| First ticket price | £6.50                          |
| Research           | £700, after Helter Skelter     |
| Light after dark   | Reaches 13 m                   |

## Model

| File                                            | What it is     | Size    | Triangles, from near to far | Made by                                            |
| ----------------------------------------------- | -------------- | ------- | --------------------------- | -------------------------------------------------- |
| [`dodgems`](../../../public/models/dodgems.glb) | The whole Ride | 1669 KB | 141,742, 53,998, 10,394     | [Code](../../../scripts/models/sources/dodgems.ts) |

Its parts, which the game can move or show one at a time:

- `dodgems`: `static`, `wheel`, `car-0`, `car-1`, `car-2`, `car-3`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=dodgems>.

The numbers come from [its definition](../../../src/simulation/content/rides/dodgems.json).

## More pictures

![Dodgems in a park](../../../docs/screenshots/dodgems.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
