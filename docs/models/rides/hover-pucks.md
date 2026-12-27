<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Hover Pucks

Glide about on a cushion of air and bounce off everything, on a giant's glowing games table.

![Hover Pucks](../../../public/pictures/ride-hover-pucks.webp)

## In the game

|                    |                                |
| ------------------ | ------------------------------ |
| Kind               | Ride with the `driving` engine |
| Size               | 8 by 5 tiles, 8 m high         |
| Room for           | 10 riders                      |
| One ride takes     | 72 seconds                     |
| Excitement         | 5.1 out of 10                  |
| Intensity          | 3.9 out of 10                  |
| Nausea             | 2.9 out of 10                  |
| Costs to build     | £6,200                         |
| First ticket price | £6.40                          |
| Research           | £900, after Dodgems            |
| Light after dark   | Reaches 14 m                   |

## Model

| File                                                    | What it is     | Size   | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ------ | --------------------------- | ------------------------------------------------------ |
| [`hover-pucks`](../../../public/models/hover-pucks.glb) | The whole Ride | 846 KB | 92,084, 32,116, 6,518       | [Code](../../../scripts/models/sources/hover-pucks.ts) |

Its parts, which the game can move or show one at a time:

- `hover-pucks`: `static`, `red-hand`, `blue-hand`, `yoke`, `car-0`, `car-1`, `car-2`, `car-3`, `car-4`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=hover-pucks>.

The numbers come from [its definition](../../../src/simulation/content/rides/hover-pucks.json).

## More pictures

![Hover Pucks in a park](../../../docs/screenshots/hover-pucks.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
