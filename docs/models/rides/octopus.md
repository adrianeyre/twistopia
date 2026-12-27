<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Octopus

A giant octopus waves its eight arms, with a spinning shell on the end of each one.

![Octopus](../../../public/pictures/ride-octopus.webp)

## In the game

|                    |                                |
| ------------------ | ------------------------------ |
| Kind               | Ride with the `spinner` engine |
| Size               | 5 by 5 tiles, 7.4 m high       |
| Room for           | 16 riders                      |
| One ride takes     | 68 seconds                     |
| Excitement         | 5.2 out of 10                  |
| Intensity          | 4.8 out of 10                  |
| Nausea             | 5.6 out of 10                  |
| Costs to build     | £5,200                         |
| First ticket price | £7.20                          |
| Research           | £550, after Teacups            |
| Light after dark   | Reaches 12 m                   |

## Model

| File                                            | What it is     | Size    | Triangles, from near to far | Made by                                            |
| ----------------------------------------------- | -------------- | ------- | --------------------------- | -------------------------------------------------- |
| [`octopus`](../../../public/models/octopus.glb) | The whole Ride | 1219 KB | 102,812, 37,376, 7,294      | [Code](../../../scripts/models/sources/octopus.ts) |

Its parts, which the game can move or show one at a time:

- `octopus`: `static`, `hub`, `arm`, `shell-0`, `shell-1`, `shell-2`, `shell-3`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=octopus>.

The numbers come from [its definition](../../../src/simulation/content/rides/octopus.json).

## More pictures

![Octopus in a park](../../../docs/screenshots/octopus.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
