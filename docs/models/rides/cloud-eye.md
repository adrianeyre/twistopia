<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Cloud Eye

A rainbow turns round a golden sun, and you ride up to the sky inside a cloud.

![Cloud Eye](../../../public/pictures/ride-cloud-eye.webp)

## In the game

|                    |                                        |
| ------------------ | -------------------------------------- |
| Kind               | Ride with the `big-wheel` engine       |
| Size               | 12 by 6 tiles, 36.5 m high             |
| Room for           | 96 riders                              |
| One ride takes     | 154 seconds                            |
| Excitement         | 5.9 out of 10                          |
| Intensity          | 2.4 out of 10                          |
| Nausea             | 1.3 out of 10                          |
| Costs to build     | £18,500                                |
| First ticket price | £12.50                                 |
| Research           | £1,900, after Grand Wheel and Sky Pods |
| Light after dark   | Reaches 20 m                           |

## Model

| File                                                | What it is     | Size    | Triangles, from near to far | Made by                                              |
| --------------------------------------------------- | -------------- | ------- | --------------------------- | ---------------------------------------------------- |
| [`cloud-eye`](../../../public/models/cloud-eye.glb) | The whole Ride | 2443 KB | 200,812, 86,488, 14,728     | [Code](../../../scripts/models/sources/cloud-eye.ts) |

Its parts, which the game can move or show one at a time:

- `cloud-eye`: `static`, `wheel`, `cabin-0`, `cabin-1`, `cabin-2`, `cabin-3`, `cabin-4`, `cabin-5`, `gear-0`, `gear-1`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=cloud-eye>.

The numbers come from [its definition](../../../src/simulation/content/rides/cloud-eye.json).

## More pictures

![Cloud Eye in a park](../../../docs/screenshots/cloud-eye.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
