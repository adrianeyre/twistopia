<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Orbiter

Six planets swing up round a golden sun, each one whirling three little moons.

![Orbiter](../../../public/pictures/ride-orbiter.webp)

## In the game

|                    |                                |
| ------------------ | ------------------------------ |
| Kind               | Ride with the `spinner` engine |
| Size               | 6 by 6 tiles, 9.5 m high       |
| Room for           | 36 riders                      |
| One ride takes     | 66 seconds                     |
| Excitement         | 6.7 out of 10                  |
| Intensity          | 6.6 out of 10                  |
| Nausea             | 7 out of 10                    |
| Costs to build     | £9,600                         |
| First ticket price | £10.50                         |
| Research           | £1,150, after Octopus          |
| Light after dark   | Reaches 14 m                   |

## Model

| File                                            | What it is     | Size    | Triangles, from near to far | Made by                                            |
| ----------------------------------------------- | -------------- | ------- | --------------------------- | -------------------------------------------------- |
| [`orbiter`](../../../public/models/orbiter.glb) | The whole Ride | 1547 KB | 114,308, 42,262, 8,132      | [Code](../../../scripts/models/sources/orbiter.ts) |

Its parts, which the game can move or show one at a time:

- `orbiter`: `static`, `hub`, `arm`, `planet-0`, `planet-1`, `planet-2`, `planet-3`, `planet-4`, `planet-5`, `moon-0`, `moon-1`, `moon-2`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=orbiter>.

The numbers come from [its definition](../../../src/simulation/content/rides/orbiter.json).

## More pictures

![Orbiter in a park](../../../docs/screenshots/orbiter.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
