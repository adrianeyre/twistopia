<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Monorail

A streamlined train that glides over the park on a single beam. You choose the way.

![Monorail](../../../public/pictures/ride-monorail.webp)

## In the game

|                    |                                  |
| ------------------ | -------------------------------- |
| Kind               | Ride with the `transport` engine |
| Size               | 6 by 3 tiles, 9.2 m high         |
| Room for           | 40 riders                        |
| One ride takes     | 33 seconds                       |
| Excitement         | 3.4 out of 10                    |
| Intensity          | 1.3 out of 10                    |
| Nausea             | 0.7 out of 10                    |
| Costs to build     | £11,500                          |
| First ticket price | £5                               |
| Research           | £1,600, after Chairlift          |
| Light after dark   | Reaches 11 m                     |

## Model

| File                                              | What it is     | Size    | Triangles, from near to far | Made by                                             |
| ------------------------------------------------- | -------------- | ------- | --------------------------- | --------------------------------------------------- |
| [`monorail`](../../../public/models/monorail.glb) | The whole Ride | 1335 KB | 99,716, 30,438, 8,906       | [Code](../../../scripts/models/sources/monorail.ts) |

Its parts, which the game can move or show one at a time:

- `monorail`: `static`, `nose`, `middle`, `tail`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=monorail>.

The numbers come from [its definition](../../../src/simulation/content/rides/monorail.json).

## More pictures

![Monorail in a park](../../../docs/screenshots/monorail.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
