<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Storm Swinger

A twister lifts a thundercloud into the sky, then tips it over while you cling on below.

![Storm Swinger](../../../public/pictures/ride-storm-swinger.webp)

## In the game

|                    |                              |
| ------------------ | ---------------------------- |
| Kind               | Ride with the `swing` engine |
| Size               | 7 by 7 tiles, 17.5 m high    |
| Room for           | 24 riders                    |
| One ride takes     | 100 seconds                  |
| Excitement         | 7 out of 10                  |
| Intensity          | 6.9 out of 10                |
| Nausea             | 6.4 out of 10                |
| Costs to build     | £12,400                      |
| First ticket price | £11                          |
| Research           | £1,700, after Comet Chains   |
| Light after dark   | Reaches 15 m                 |

## Model

| File                                                        | What it is     | Size    | Triangles, from near to far | Made by                                                  |
| ----------------------------------------------------------- | -------------- | ------- | --------------------------- | -------------------------------------------------------- |
| [`storm-swinger`](../../../public/models/storm-swinger.glb) | The whole Ride | 1503 KB | 122,676, 43,900, 7,206      | [Code](../../../scripts/models/sources/storm-swinger.ts) |

Its parts, which the game can move or show one at a time:

- `storm-swinger`: `static`, `ring`, `lift`, `chair-0`, `chair-1`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=storm-swinger>.

The numbers come from [its definition](../../../src/simulation/content/rides/storm-swinger.json).

## More pictures

![Storm Swinger in a park](../../../docs/screenshots/storm-swinger.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
