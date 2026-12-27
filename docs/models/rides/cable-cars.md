<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Cable Cars

Float high above the park in a glass cabin for eight, from a station carved into the crag.

![Cable Cars](../../../public/pictures/ride-cable-cars.webp)

## In the game

|                    |                                  |
| ------------------ | -------------------------------- |
| Kind               | Ride with the `transport` engine |
| Size               | 6 by 4 tiles, 15 m high          |
| Room for           | 40 riders                        |
| One ride takes     | 67 seconds                       |
| Excitement         | 4.2 out of 10                    |
| Intensity          | 1.6 out of 10                    |
| Nausea             | 1.1 out of 10                    |
| Costs to build     | £13,800                          |
| First ticket price | £6                               |
| Research           | £1,700, after Chairlift          |
| Light after dark   | Reaches 11 m                     |

## Model

| File                                                  | What it is     | Size    | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | -------------- | ------- | --------------------------- | ----------------------------------------------------- |
| [`cable-cars`](../../../public/models/cable-cars.glb) | The whole Ride | 1564 KB | 74,602, 27,346, 7,294       | [Code](../../../scripts/models/sources/cable-cars.ts) |

Its parts, which the game can move or show one at a time:

- `cable-cars`: `static`, `cabin`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=cable-cars>.

The numbers come from [its definition](../../../src/simulation/content/rides/cable-cars.json).

## More pictures

![Cable Cars in a park](../../../docs/screenshots/cable-cars.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
