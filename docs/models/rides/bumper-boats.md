<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Bumper Boats

Steer a fat rubber boat round the pool and bump your friends, while a whale spouts behind you.

![Bumper Boats](../../../public/pictures/ride-bumper-boats.webp)

## In the game

|                    |                                |
| ------------------ | ------------------------------ |
| Kind               | Ride with the `driving` engine |
| Size               | 7 by 8 tiles, 7.6 m high       |
| Room for           | 10 riders                      |
| One ride takes     | 90 seconds                     |
| Excitement         | 4.5 out of 10                  |
| Intensity          | 2.6 out of 10                  |
| Nausea             | 1.5 out of 10                  |
| Costs to build     | £4,600                         |
| First ticket price | £6                             |
| Research           | £550, after Dodgems            |
| Light after dark   | Reaches 14 m                   |

## Model

| File                                                      | What it is     | Size    | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------- |
| [`bumper-boats`](../../../public/models/bumper-boats.glb) | The whole Ride | 2079 KB | 134,702, 49,894, 10,552     | [Code](../../../scripts/models/sources/bumper-boats.ts) |

Its parts, which the game can move or show one at a time:

- `bumper-boats`: `static`, `wheel`, `car-0`, `car-1`, `car-2`, `car-3`, `car-4`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=bumper-boats>.

The numbers come from [its definition](../../../src/simulation/content/rides/bumper-boats.json).

## More pictures

![Bumper Boats in a park](../../../docs/screenshots/bumper-boats.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
