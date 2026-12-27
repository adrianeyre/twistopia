<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Piston

Ride a mighty steam engine, pumping up and down faster and faster while the flywheel spins.

![Piston](../../../public/pictures/ride-piston.webp)

## In the game

|                    |                                   |
| ------------------ | --------------------------------- |
| Kind               | Ride with the `drop-tower` engine |
| Size               | 4 by 4 tiles, 18 m high           |
| Room for           | 16 riders                         |
| One ride takes     | 39.65 seconds                     |
| Excitement         | 5.8 out of 10                     |
| Intensity          | 5.6 out of 10                     |
| Nausea             | 5 out of 10                       |
| Costs to build     | £6,400                            |
| First ticket price | £8.20                             |
| Research           | £760, after Bell Ringer           |
| Light after dark   | Reaches 11 m                      |

## Model

| File                                          | What it is     | Size    | Triangles, from near to far | Made by                                           |
| --------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------- |
| [`piston`](../../../public/models/piston.glb) | The whole Ride | 1812 KB | 147,228, 50,692, 7,154      | [Code](../../../scripts/models/sources/piston.ts) |

Its parts, which the game can move or show one at a time:

- `piston`: `static`, `flywheel`, `governor`, `carriage`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=piston>.

The numbers come from [its definition](../../../src/simulation/content/rides/piston.json).

## More pictures

![Piston in a park](../../../docs/screenshots/piston.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
