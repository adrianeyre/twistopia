<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Tower Swings

Seats for two that spin their way up a tower to fly high above the trees.

![Tower Swings](../../../public/pictures/ride-tower-swings.webp)

## In the game

|                    |                              |
| ------------------ | ---------------------------- |
| Kind               | Ride with the `swing` engine |
| Size               | 5 by 5 tiles, 32 m high      |
| Room for           | 24 riders                    |
| One ride takes     | 104 seconds                  |
| Excitement         | 6.3 out of 10                |
| Intensity          | 5.8 out of 10                |
| Nausea             | 4.5 out of 10                |
| Costs to build     | £11,000                      |
| First ticket price | £9.50                        |
| Research           | £1,300, after Wave Swinger   |
| Light after dark   | Reaches 11 m                 |

## Model

| File                                                      | What it is     | Size    | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------- |
| [`tower-swings`](../../../public/models/tower-swings.glb) | The whole Ride | 1721 KB | 130,854, 43,716, 6,312      | [Code](../../../scripts/models/sources/tower-swings.ts) |

Its parts, which the game can move or show one at a time:

- `tower-swings`: `static`, `ring`, `lift`, `chair-0`, `chair-1`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=tower-swings>.

The numbers come from [its definition](../../../src/simulation/content/rides/tower-swings.json).

## More pictures

![Tower Swings in a park](../../../docs/screenshots/tower-swings.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
