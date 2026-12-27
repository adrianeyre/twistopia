<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Pterosaur Perch

Steer a flapping pterosaur high round its nest, on top of a rumbling volcano.

![Pterosaur Perch](../../../public/pictures/ride-pterosaur-perch.webp)

## In the game

|                    |                                   |
| ------------------ | --------------------------------- |
| Kind               | Ride with the `arm-lifter` engine |
| Size               | 5 by 5 tiles, 11 m high           |
| Room for           | 16 riders                         |
| One ride takes     | 74 seconds                        |
| Excitement         | 5.3 out of 10                     |
| Intensity          | 3.6 out of 10                     |
| Nausea             | 3 out of 10                       |
| Costs to build     | £5,400                            |
| First ticket price | £7.40                             |
| Research           | £650, after Biplanes              |
| Light after dark   | Reaches 12 m                      |

## Model

| File                                                            | What it is     | Size    | Triangles, from near to far | Made by                                                    |
| --------------------------------------------------------------- | -------------- | ------- | --------------------------- | ---------------------------------------------------------- |
| [`pterosaur-perch`](../../../public/models/pterosaur-perch.glb) | The whole Ride | 1435 KB | 126,892, 41,546, 9,500      | [Code](../../../scripts/models/sources/pterosaur-perch.ts) |

Its parts, which the game can move or show one at a time:

- `pterosaur-perch`: `static`, `hub`, `arm`, `car-0`, `car-1`, `car-2`, `wing-left`, `wing-right`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=pterosaur-perch>.

The numbers come from [its definition](../../../src/simulation/content/rides/pterosaur-perch.json).

## More pictures

![Pterosaur Perch in a park](../../../docs/screenshots/pterosaur-perch.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
