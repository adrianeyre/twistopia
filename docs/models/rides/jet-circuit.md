<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Jet Circuit

Strap into a chrome jet and bank hard round the racing pylons, faster than anything else on arms.

![Jet Circuit](../../../public/pictures/ride-jet-circuit.webp)

## In the game

|                    |                                   |
| ------------------ | --------------------------------- |
| Kind               | Ride with the `arm-lifter` engine |
| Size               | 6 by 6 tiles, 12 m high           |
| Room for           | 20 riders                         |
| One ride takes     | 72 seconds                        |
| Excitement         | 6.2 out of 10                     |
| Intensity          | 5.4 out of 10                     |
| Nausea             | 4.2 out of 10                     |
| Costs to build     | £8,800                            |
| First ticket price | £9.50                             |
| Research           | £950, after Biplanes              |
| Light after dark   | Reaches 14 m                      |

## Model

| File                                                    | What it is     | Size    | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------ |
| [`jet-circuit`](../../../public/models/jet-circuit.glb) | The whole Ride | 1759 KB | 143,748, 57,100, 10,812     | [Code](../../../scripts/models/sources/jet-circuit.ts) |

Its parts, which the game can move or show one at a time:

- `jet-circuit`: `static`, `hub`, `arm`, `car-0`, `car-1`, `car-2`, `car-3`, `car-4`, `turbine`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=jet-circuit>.

The numbers come from [its definition](../../../src/simulation/content/rides/jet-circuit.json).

## More pictures

![Jet Circuit in a park](../../../docs/screenshots/jet-circuit.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
