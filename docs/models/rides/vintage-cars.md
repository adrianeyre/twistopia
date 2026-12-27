<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Vintage Cars

Squeeze the horn and rattle along a winding lane in a polished motor car from long ago.

![Vintage Cars](../../../public/pictures/ride-vintage-cars.webp)

## In the game

|                    |                                  |
| ------------------ | -------------------------------- |
| Kind               | Ride with the `transport` engine |
| Size               | 7 by 4 tiles, 7.4 m high         |
| Room for           | 20 riders                        |
| One ride takes     | 46 seconds                       |
| Excitement         | 3.1 out of 10                    |
| Intensity          | 0.9 out of 10                    |
| Nausea             | 0.5 out of 10                    |
| Costs to build     | £4,600                           |
| First ticket price | £4.50                            |
| Research           | £420, after Tractor Trail        |
| Light after dark   | Reaches 11 m                     |

## Model

| File                                                      | What it is     | Size    | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------- |
| [`vintage-cars`](../../../public/models/vintage-cars.glb) | The whole Ride | 1426 KB | 94,688, 33,018, 9,154       | [Code](../../../scripts/models/sources/vintage-cars.ts) |

Its parts, which the game can move or show one at a time:

- `vintage-cars`: `static`, `car-0`, `wheel`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=vintage-cars>.

The numbers come from [its definition](../../../src/simulation/content/rides/vintage-cars.json).

## More pictures

![Vintage Cars in a park](../../../docs/screenshots/vintage-cars.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
