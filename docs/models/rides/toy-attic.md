<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Toy Attic

Shrink to the size of a toy and wind through an attic where the bears, blocks and tin soldiers wake up.

![Toy Attic](../../../public/pictures/ride-toy-attic.webp)

## In the game

|                    |                                  |
| ------------------ | -------------------------------- |
| Kind               | Ride with the `dark-ride` engine |
| Size               | 6 by 5 tiles, 14 m high          |
| Room for           | 10 riders                        |
| One ride takes     | 37 seconds                       |
| Excitement         | 3.8 out of 10                    |
| Intensity          | 1.5 out of 10                    |
| Nausea             | 1 out of 10                      |
| Costs to build     | £5,600                           |
| First ticket price | £5.50                            |
| Research           | £600, after Teacups              |
| Light after dark   | Reaches 11 m                     |

## Model

| File                                                | What it is     | Size    | Triangles, from near to far | Made by                                              |
| --------------------------------------------------- | -------------- | ------- | --------------------------- | ---------------------------------------------------- |
| [`toy-attic`](../../../public/models/toy-attic.glb) | The whole Ride | 2600 KB | 159,824, 54,880, 8,786      | [Code](../../../scripts/models/sources/toy-attic.ts) |

Its parts, which the game can move or show one at a time:

- `toy-attic`: `static`, `inside`, `car`, `door-left`, `door-right`, `inside-jack`, `inside-lid`, `inside-teddy`, `inside-teddy-pink`, `inside-teddy-blue`, `inside-teapot`, `inside-drummer`, `inside-soldier`, `inside-salute`, `inside-train`, `inside-dancer`, `inside-top`, `inside-top-green`, `inside-horse`, `inside-plane`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=toy-attic>.

The numbers come from [its definition](../../../src/simulation/content/rides/toy-attic.json).

## More pictures

![Toy Attic in a park](../../../docs/screenshots/toy-attic.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
