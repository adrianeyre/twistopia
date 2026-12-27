<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Sky Pedals

Pedal a flying machine for two along slim rails, with a propeller that spins as you go.

![Sky Pedals](../../../public/pictures/ride-sky-pedals.webp)

## In the game

|                    |                                  |
| ------------------ | -------------------------------- |
| Kind               | Ride with the `transport` engine |
| Size               | 6 by 4 tiles, 9.8 m high         |
| Room for           | 10 riders                        |
| One ride takes     | 50 seconds                       |
| Excitement         | 4 out of 10                      |
| Intensity          | 1.9 out of 10                    |
| Nausea             | 0.9 out of 10                    |
| Costs to build     | £7,200                           |
| First ticket price | £5                               |
| Research           | £750, after Chairlift            |
| Light after dark   | Reaches 10 m                     |

## Model

| File                                                  | What it is     | Size    | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | -------------- | ------- | --------------------------- | ----------------------------------------------------- |
| [`sky-pedals`](../../../public/models/sky-pedals.glb) | The whole Ride | 1604 KB | 101,720, 35,002, 10,568     | [Code](../../../scripts/models/sources/sky-pedals.ts) |

Its parts, which the game can move or show one at a time:

- `sky-pedals`: `static`, `flyer`, `propeller`, `chain-wheel`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=sky-pedals>.

The numbers come from [its definition](../../../src/simulation/content/rides/sky-pedals.json).

## More pictures

![Sky Pedals in a park](../../../docs/screenshots/sky-pedals.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
