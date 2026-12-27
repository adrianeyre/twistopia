<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Tractor Trail

Chug round the farm on a little tractor, over the duck pond and past the animals.

![Tractor Trail](../../../public/pictures/ride-tractor-trail.webp)

## In the game

|                    |                                |
| ------------------ | ------------------------------ |
| Kind               | Ride with the `driving` engine |
| Size               | 10 by 8 tiles, 5.6 m high      |
| Room for           | 18 riders                      |
| One ride takes     | 96 seconds                     |
| Excitement         | 2.9 out of 10                  |
| Intensity          | 0.9 out of 10                  |
| Nausea             | 0.5 out of 10                  |
| Costs to build     | £3,400                         |
| First ticket price | £4.50                          |
| Research           | £300, after Gallopers          |
| Light after dark   | Reaches 14 m                   |

## Model

| File                                                        | What it is     | Size    | Triangles, from near to far | Made by                                                  |
| ----------------------------------------------------------- | -------------- | ------- | --------------------------- | -------------------------------------------------------- |
| [`tractor-trail`](../../../public/models/tractor-trail.glb) | The whole Ride | 2756 KB | 214,438, 72,438, 14,232     | [Code](../../../scripts/models/sources/tractor-trail.ts) |

Its parts, which the game can move or show one at a time:

- `tractor-trail`: `static`, `front-wheel`, `back-wheel`, `steering-wheel`, `car-0`, `car-1`, `car-2`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=tractor-trail>.

The numbers come from [its definition](../../../src/simulation/content/rides/tractor-trail.json).

## More pictures

![Tractor Trail in a park](../../../docs/screenshots/tractor-trail.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
