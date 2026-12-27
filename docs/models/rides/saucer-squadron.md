<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Saucer Squadron

Fly with a small green pilot round the mother ship. The cow is quite all right, thank you.

![Saucer Squadron](../../../public/pictures/ride-saucer-squadron.webp)

## In the game

|                    |                                   |
| ------------------ | --------------------------------- |
| Kind               | Ride with the `arm-lifter` engine |
| Size               | 5 by 5 tiles, 11.5 m high         |
| Room for           | 18 riders                         |
| One ride takes     | 70 seconds                        |
| Excitement         | 5.4 out of 10                     |
| Intensity          | 3.4 out of 10                     |
| Nausea             | 3.2 out of 10                     |
| Costs to build     | £6,200                            |
| First ticket price | £7.80                             |
| Research           | £680, after Paper Planes          |
| Light after dark   | Reaches 12 m                      |

## Model

| File                                                            | What it is     | Size    | Triangles, from near to far | Made by                                                    |
| --------------------------------------------------------------- | -------------- | ------- | --------------------------- | ---------------------------------------------------------- |
| [`saucer-squadron`](../../../public/models/saucer-squadron.glb) | The whole Ride | 1740 KB | 137,586, 49,468, 9,256      | [Code](../../../scripts/models/sources/saucer-squadron.ts) |

Its parts, which the game can move or show one at a time:

- `saucer-squadron`: `static`, `hub`, `arm`, `car-0`, `car-1`, `car-2`, `ring`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=saucer-squadron>.

The numbers come from [its definition](../../../src/simulation/content/rides/saucer-squadron.json).

## More pictures

![Saucer Squadron in a park](../../../docs/screenshots/saucer-squadron.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
