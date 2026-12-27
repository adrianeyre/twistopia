<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Teacups

Take a seat at the tea party, where the cups, the tables and the floor all turn at once.

![Teacups](../../../public/pictures/ride-teacups.webp)

## In the game

|                    |                                |
| ------------------ | ------------------------------ |
| Kind               | Ride with the `spinner` engine |
| Size               | 5 by 5 tiles, 6.2 m high       |
| Room for           | 36 riders                      |
| One ride takes     | 66 seconds                     |
| Excitement         | 4.2 out of 10                  |
| Intensity          | 2.6 out of 10                  |
| Nausea             | 4.4 out of 10                  |
| Costs to build     | £3,800                         |
| First ticket price | £5.80                          |
| Research           | £300, after Gallopers          |
| Light after dark   | Reaches 11 m                   |

## Model

| File                                            | What it is     | Size    | Triangles, from near to far | Made by                                            |
| ----------------------------------------------- | -------------- | ------- | --------------------------- | -------------------------------------------------- |
| [`teacups`](../../../public/models/teacups.glb) | The whole Ride | 1095 KB | 96,024, 45,830, 7,370       | [Code](../../../scripts/models/sources/teacups.ts) |

Its parts, which the game can move or show one at a time:

- `teacups`: `static`, `deck`, `table`, `cup-0`, `cup-1`, `cup-2`, `cup-3`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=teacups>.

The numbers come from [its definition](../../../src/simulation/content/rides/teacups.json).

## More pictures

![Teacups in a park](../../../docs/screenshots/teacups.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
