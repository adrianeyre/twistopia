<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Haunted Walk

Step into the mouth of the old hollow tree, and tiptoe through the night wood to the chapel.

![Haunted Walk](../../../public/pictures/ride-haunted-walk.webp)

## In the game

|                    |                                     |
| ------------------ | ----------------------------------- |
| Kind               | Ride with the `walk-through` engine |
| Size               | 7 by 7 tiles, 12 m high             |
| Room for           | 14 riders                           |
| One ride takes     | 94 seconds                          |
| Excitement         | 4.9 out of 10                       |
| Intensity          | 3.1 out of 10                       |
| Nausea             | 0.6 out of 10                       |
| Costs to build     | £5,600                              |
| First ticket price | £6.20                               |
| Research           | £750, after Ghost Manor             |
| Light after dark   | Reaches 13 m                        |

## Model

| File                                                      | What it is     | Size    | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------- |
| [`haunted-walk`](../../../public/models/haunted-walk.glb) | The whole Ride | 2800 KB | 180,454, 78,396, 7,164      | [Code](../../../scripts/models/sources/haunted-walk.ts) |

Its parts, which the game can move or show one at a time:

- `haunted-walk`: `static`, `inside`, `inside-bat`, `inside-ghost`, `inside-coffin-lid`, `inside-organist`, `inside-witch`, `inside-ladle`, `inside-spider`, `inside-chandelier`, `inside-owl`, `inside-wisp`, `inside-skeleton`, `inside-hand`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=haunted-walk>.

The numbers come from [its definition](../../../src/simulation/content/rides/haunted-walk.json).

## More pictures

![Haunted Walk in a park](../../../docs/screenshots/haunted-walk.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
