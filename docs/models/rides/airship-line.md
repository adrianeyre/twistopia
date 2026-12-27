<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Airship Line

Sail over the rooftops in a silver airship, from a mooring mast to wherever you like and back.

![Airship Line](../../../public/pictures/ride-airship-line.webp)

## In the game

|                    |                                         |
| ------------------ | --------------------------------------- |
| Kind               | Ride with the `transport` engine        |
| Size               | 7 by 6 tiles, 18 m high                 |
| Room for           | 20 riders                               |
| One ride takes     | 50 seconds                              |
| Excitement         | 5 out of 10                             |
| Intensity          | 1.8 out of 10                           |
| Nausea             | 1.2 out of 10                           |
| Costs to build     | £19,800                                 |
| First ticket price | £7.50                                   |
| Research           | £2,300, after Cable Cars and Sky Pedals |
| Light after dark   | Reaches 13 m                            |

## Model

| File                                                      | What it is     | Size    | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------- |
| [`airship-line`](../../../public/models/airship-line.glb) | The whole Ride | 2177 KB | 156,722, 53,034, 13,906     | [Code](../../../scripts/models/sources/airship-line.ts) |

Its parts, which the game can move or show one at a time:

- `airship-line`: `static`, `airship`, `propeller`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=airship-line>.

The numbers come from [its definition](../../../src/simulation/content/rides/airship-line.json).

## More pictures

![Airship Line in a park](../../../docs/screenshots/airship-line.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
