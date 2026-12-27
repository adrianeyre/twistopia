<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Bungee Sphere

Climb inside a ball on a giant catapult. The bands stretch, somebody lets go, and up you ping!

![Bungee Sphere](../../../public/pictures/ride-bungee-sphere.webp)

## In the game

|                    |                               |
| ------------------ | ----------------------------- |
| Kind               | Ride with the `thrill` engine |
| Size               | 5 by 4 tiles, 20 m high       |
| Room for           | 6 riders                      |
| One ride takes     | 56 seconds                    |
| Excitement         | 7.8 out of 10                 |
| Intensity          | 8 out of 10                   |
| Nausea             | 6.6 out of 10                 |
| Costs to build     | £8,600                        |
| First ticket price | £12.50                        |
| Research           | £1,700, after Loop Swing      |
| Light after dark   | Reaches 11 m                  |

## Model

| File                                                        | What it is     | Size    | Triangles, from near to far | Made by                                                  |
| ----------------------------------------------------------- | -------------- | ------- | --------------------------- | -------------------------------------------------------- |
| [`bungee-sphere`](../../../public/models/bungee-sphere.glb) | The whole Ride | 1281 KB | 96,624, 32,770, 5,958       | [Code](../../../scripts/models/sources/bungee-sphere.ts) |

Its parts, which the game can move or show one at a time:

- `bungee-sphere`: `static`, `axle`, `ball`, `band`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=bungee-sphere>.

The numbers come from [its definition](../../../src/simulation/content/rides/bungee-sphere.json).

## More pictures

![Bungee Sphere in a park](../../../docs/screenshots/bungee-sphere.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
