<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Flying Elephants of Brass

Polished brass elephants puff steam, flap their canvas wings and climb round a clockwork tower.

![Flying Elephants of Brass](../../../public/pictures/ride-flying-elephants-of-brass.webp)

## In the game

|                    |                                   |
| ------------------ | --------------------------------- |
| Kind               | Ride with the `arm-lifter` engine |
| Size               | 5 by 5 tiles, 10.8 m high         |
| Room for           | 16 riders                         |
| One ride takes     | 76 seconds                        |
| Excitement         | 5 out of 10                       |
| Intensity          | 2.4 out of 10                     |
| Nausea             | 2.2 out of 10                     |
| Costs to build     | £5,800                            |
| First ticket price | £7.60                             |
| Research           | £620, after Biplanes              |
| Light after dark   | Reaches 12 m                      |

## Model

| File                                                                                | What it is     | Size    | Triangles, from near to far | Made by                                                              |
| ----------------------------------------------------------------------------------- | -------------- | ------- | --------------------------- | -------------------------------------------------------------------- |
| [`flying-elephants-of-brass`](../../../public/models/flying-elephants-of-brass.glb) | The whole Ride | 1552 KB | 153,548, 58,298, 9,790      | [Code](../../../scripts/models/sources/flying-elephants-of-brass.ts) |

Its parts, which the game can move or show one at a time:

- `flying-elephants-of-brass`: `static`, `hub`, `arm`, `car-0`, `car-1`, `car-2`, `car-3`, `wing-left`, `wing-right`, `propeller`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=flying-elephants-of-brass>.

The numbers come from [its definition](../../../src/simulation/content/rides/flying-elephants-of-brass.json).

## More pictures

![Flying Elephants of Brass in a park](../../../docs/screenshots/flying-elephants-of-brass.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
