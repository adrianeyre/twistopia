<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Biplanes

Take the controls of a little biplane, and climb or dive round the airfield tower.

![Biplanes](../../../public/pictures/ride-biplanes.webp)

## In the game

|                    |                                   |
| ------------------ | --------------------------------- |
| Kind               | Ride with the `arm-lifter` engine |
| Size               | 5 by 5 tiles, 9.6 m high          |
| Room for           | 16 riders                         |
| One ride takes     | 70 seconds                        |
| Excitement         | 4.6 out of 10                     |
| Intensity          | 2.6 out of 10                     |
| Nausea             | 2.4 out of 10                     |
| Costs to build     | £4,200                            |
| First ticket price | £6.50                             |
| Research           | £450, after Bumblebees            |
| Light after dark   | Reaches 11 m                      |

## Model

| File                                              | What it is     | Size    | Triangles, from near to far | Made by                                             |
| ------------------------------------------------- | -------------- | ------- | --------------------------- | --------------------------------------------------- |
| [`biplanes`](../../../public/models/biplanes.glb) | The whole Ride | 1158 KB | 111,790, 43,476, 9,658      | [Code](../../../scripts/models/sources/biplanes.ts) |

Its parts, which the game can move or show one at a time:

- `biplanes`: `static`, `hub`, `arm`, `car-0`, `car-1`, `car-2`, `car-3`, `propeller`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=biplanes>.

The numbers come from [its definition](../../../src/simulation/content/rides/biplanes.json).

## More pictures

![Biplanes in a park](../../../docs/screenshots/biplanes.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
