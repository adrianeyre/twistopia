<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Parachute Tower

Rise to the steel flower in the sky, then drift gently down under a silk parachute built for two.

![Parachute Tower](../../../public/pictures/ride-parachute-tower.webp)

## In the game

|                    |                                   |
| ------------------ | --------------------------------- |
| Kind               | Ride with the `drop-tower` engine |
| Size               | 5 by 5 tiles, 30 m high           |
| Room for           | 12 riders                         |
| One ride takes     | 60.9 seconds                      |
| Excitement         | 5.6 out of 10                     |
| Intensity          | 4.2 out of 10                     |
| Nausea             | 2.9 out of 10                     |
| Costs to build     | £7,800                            |
| First ticket price | £8.60                             |
| Research           | £850, after Beanstalk             |
| Light after dark   | Reaches 13 m                      |

## Model

| File                                                            | What it is     | Size    | Triangles, from near to far | Made by                                                    |
| --------------------------------------------------------------- | -------------- | ------- | --------------------------- | ---------------------------------------------------------- |
| [`parachute-tower`](../../../public/models/parachute-tower.glb) | The whole Ride | 2035 KB | 154,612, 53,028, 8,258      | [Code](../../../scripts/models/sources/parachute-tower.ts) |

Its parts, which the game can move or show one at a time:

- `parachute-tower`: `static`, `carriage`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=parachute-tower>.

The numbers come from [its definition](../../../src/simulation/content/rides/parachute-tower.json).

## More pictures

![Parachute Tower in a park](../../../docs/screenshots/parachute-tower.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
