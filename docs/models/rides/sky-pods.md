<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Sky Pods

A great ring with no spokes and no middle, which lifts quiet round pods up into the sky.

![Sky Pods](../../../public/pictures/ride-sky-pods.webp)

## In the game

|                    |                                  |
| ------------------ | -------------------------------- |
| Kind               | Ride with the `big-wheel` engine |
| Size               | 10 by 4 tiles, 30.5 m high       |
| Room for           | 56 riders                        |
| One ride takes     | 134 seconds                      |
| Excitement         | 5.1 out of 10                    |
| Intensity          | 2.1 out of 10                    |
| Nausea             | 1.2 out of 10                    |
| Costs to build     | £12,500                          |
| First ticket price | £9.50                            |
| Research           | £1,250, after Balloon Wheel      |
| Light after dark   | Reaches 17 m                     |

## Model

| File                                              | What it is     | Size    | Triangles, from near to far | Made by                                             |
| ------------------------------------------------- | -------------- | ------- | --------------------------- | --------------------------------------------------- |
| [`sky-pods`](../../../public/models/sky-pods.glb) | The whole Ride | 2062 KB | 181,060, 79,652, 9,240      | [Code](../../../scripts/models/sources/sky-pods.ts) |

Its parts, which the game can move or show one at a time:

- `sky-pods`: `static`, `wheel`, `cabin-0`, `cabin-1`, `cabin-2`, `cabin-3`, `gear-0`, `gear-1`, `gear-2`, `gear-3`, `gear-4`, `gear-5`, `gear-6`, `gear-7`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=sky-pods>.

The numbers come from [its definition](../../../src/simulation/content/rides/sky-pods.json).

## More pictures

![Sky Pods in a park](../../../docs/screenshots/sky-pods.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
