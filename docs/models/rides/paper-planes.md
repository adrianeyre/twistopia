<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Paper Planes

Fold yourself into a paper dart and swoop over a school desk, round a pot of giant pencils.

![Paper Planes](../../../public/pictures/ride-paper-planes.webp)

## In the game

|                    |                                   |
| ------------------ | --------------------------------- |
| Kind               | Ride with the `arm-lifter` engine |
| Size               | 5 by 5 tiles, 9.8 m high          |
| Room for           | 10 riders                         |
| One ride takes     | 58 seconds                        |
| Excitement         | 4.4 out of 10                     |
| Intensity          | 2.5 out of 10                     |
| Nausea             | 2.3 out of 10                     |
| Costs to build     | £3,600                            |
| First ticket price | £5.40                             |
| Research           | £380, after Bumblebees            |
| Light after dark   | Reaches 11 m                      |

## Model

| File                                                      | What it is     | Size    | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------- |
| [`paper-planes`](../../../public/models/paper-planes.glb) | The whole Ride | 1120 KB | 72,884, 29,634, 6,726       | [Code](../../../scripts/models/sources/paper-planes.ts) |

Its parts, which the game can move or show one at a time:

- `paper-planes`: `static`, `hub`, `arm`, `car-0`, `car-1`, `car-2`, `car-3`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=paper-planes>.

The numbers come from [its definition](../../../src/simulation/content/rides/paper-planes.json).

## More pictures

![Paper Planes in a park](../../../docs/screenshots/paper-planes.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
