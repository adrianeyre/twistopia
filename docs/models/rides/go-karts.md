<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Go-Karts

Race low, noisy karts round a twisting circuit, and overtake if you can.

![Go-Karts](../../../public/pictures/ride-go-karts.webp)

## In the game

|                    |                                |
| ------------------ | ------------------------------ |
| Kind               | Ride with the `driving` engine |
| Size               | 12 by 8 tiles, 6.6 m high      |
| Room for           | 8 riders                       |
| One ride takes     | 90 seconds                     |
| Excitement         | 6.4 out of 10                  |
| Intensity          | 5.2 out of 10                  |
| Nausea             | 2.2 out of 10                  |
| Costs to build     | £9,200                         |
| First ticket price | £9.50                          |
| Research           | £1,100, after Dodgems          |
| Light after dark   | Reaches 17 m                   |

## Model

| File                                              | What it is     | Size    | Triangles, from near to far | Made by                                             |
| ------------------------------------------------- | -------------- | ------- | --------------------------- | --------------------------------------------------- |
| [`go-karts`](../../../public/models/go-karts.glb) | The whole Ride | 2071 KB | 167,660, 56,160, 11,678     | [Code](../../../scripts/models/sources/go-karts.ts) |

Its parts, which the game can move or show one at a time:

- `go-karts`: `static`, `front-wheel`, `back-wheel`, `steering-wheel`, `car-0`, `car-1`, `car-2`, `car-3`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=go-karts>.

The numbers come from [its definition](../../../src/simulation/content/rides/go-karts.json).

## More pictures

![Go-Karts in a park](../../../docs/screenshots/go-karts.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
