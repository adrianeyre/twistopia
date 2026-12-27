<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Ball Pit Fort

Storm a fort made of giant toy blocks, then slide off the wall into thousands of soft balls.

![Ball Pit Fort](../../../public/pictures/ride-ball-pit-fort.webp)

## In the game

|                    |                              |
| ------------------ | ---------------------------- |
| Kind               | Ride with the `route` engine |
| Size               | 5 by 5 tiles, 9.5 m high     |
| Room for           | 13 riders                    |
| One ride takes     | 32 seconds                   |
| Excitement         | 3.2 out of 10                |
| Intensity          | 1.2 out of 10                |
| Nausea             | 0.4 out of 10                |
| Costs to build     | £2,400                       |
| First ticket price | £3.20                        |
| Research           | £300, after Helter Skelter   |
| Light after dark   | Reaches 9 m                  |

## Model

| File                                                        | What it is     | Size    | Triangles, from near to far | Made by                                                  |
| ----------------------------------------------------------- | -------------- | ------- | --------------------------- | -------------------------------------------------------- |
| [`ball-pit-fort`](../../../public/models/ball-pit-fort.glb) | The whole Ride | 1793 KB | 132,090, 35,318, 6,240      | [Code](../../../scripts/models/sources/ball-pit-fort.ts) |

Its parts, which the game can move or show one at a time:

- `ball-pit-fort`: `static`, `crane`, `hook`, `fountain`, `fountain-two`, `jack`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=ball-pit-fort>.

The numbers come from [its definition](../../../src/simulation/content/rides/ball-pit-fort.json).

## More pictures

![Ball Pit Fort in a park](../../../docs/screenshots/ball-pit-fort.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
