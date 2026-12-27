<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Gliders

Launch off the mountain under a bright cloth wing, and soar as high as you dare.

![Gliders](../../../public/pictures/ride-gliders.webp)

## In the game

|                    |                                   |
| ------------------ | --------------------------------- |
| Kind               | Ride with the `arm-lifter` engine |
| Size               | 6 by 6 tiles, 13 m high           |
| Room for           | 16 riders                         |
| One ride takes     | 82 seconds                        |
| Excitement         | 5.9 out of 10                     |
| Intensity          | 3.7 out of 10                     |
| Nausea             | 3 out of 10                       |
| Costs to build     | £7,600                            |
| First ticket price | £8.80                             |
| Research           | £820, after Pterosaur Perch       |
| Light after dark   | Reaches 13 m                      |

## Model

| File                                            | What it is     | Size    | Triangles, from near to far | Made by                                            |
| ----------------------------------------------- | -------------- | ------- | --------------------------- | -------------------------------------------------- |
| [`gliders`](../../../public/models/gliders.glb) | The whole Ride | 1819 KB | 125,882, 44,428, 10,652     | [Code](../../../scripts/models/sources/gliders.ts) |

Its parts, which the game can move or show one at a time:

- `gliders`: `static`, `hub`, `arm`, `car-0`, `car-1`, `car-2`, `car-3`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=gliders>.

The numbers come from [its definition](../../../src/simulation/content/rides/gliders.json).

## More pictures

![Gliders in a park](../../../docs/screenshots/gliders.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
