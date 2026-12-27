<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Wave Tank

Ride out the storm in a giant paper boat, round and round the biggest bath in the world.

![Wave Tank](../../../public/pictures/ride-wave-tank.webp)

## In the game

|                    |                              |
| ------------------ | ---------------------------- |
| Kind               | Ride with the `water` engine |
| Size               | 9 by 11 tiles, 9.6 m high    |
| Room for           | 8 riders                     |
| One ride takes     | 41 seconds                   |
| Excitement         | 5.2 out of 10                |
| Intensity          | 3.8 out of 10                |
| Nausea             | 4.6 out of 10                |
| Costs to build     | £8,600                       |
| First ticket price | £6.50                        |
| Research           | £850, after Swan Boats       |
| Light after dark   | Reaches 16 m                 |

## Model

| File                                                | What it is     | Size    | Triangles, from near to far | Made by                                              |
| --------------------------------------------------- | -------------- | ------- | --------------------------- | ---------------------------------------------------- |
| [`wave-tank`](../../../public/models/wave-tank.glb) | The whole Ride | 1802 KB | 136,452, 50,180, 9,214      | [Code](../../../scripts/models/sources/wave-tank.ts) |

Its parts, which the game can move or show one at a time:

- `wave-tank`: `static`, `swell`, `plug`, `foam-0`, `foam-1`, `boat-0`, `boat-1`, `boat-2`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=wave-tank>.

The numbers come from [its definition](../../../src/simulation/content/rides/wave-tank.json).

## More pictures

![Wave Tank in a park](../../../docs/screenshots/wave-tank.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
