<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Stock Cars

Battered old bangers, a dusty oval and a roaring grandstand. A dent or two is part of the fun!

![Stock Cars](../../../public/pictures/ride-stock-cars.webp)

## In the game

|                    |                                |
| ------------------ | ------------------------------ |
| Kind               | Ride with the `driving` engine |
| Size               | 12 by 8 tiles, 10 m high       |
| Room for           | 12 riders                      |
| One ride takes     | 84 seconds                     |
| Excitement         | 7.1 out of 10                  |
| Intensity          | 6.4 out of 10                  |
| Nausea             | 3.6 out of 10                  |
| Costs to build     | £12,800                        |
| First ticket price | £10.80                         |
| Research           | £1,400, after Go-Karts         |
| Light after dark   | Reaches 18 m                   |

## Model

| File                                                  | What it is     | Size    | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | -------------- | ------- | --------------------------- | ----------------------------------------------------- |
| [`stock-cars`](../../../public/models/stock-cars.glb) | The whole Ride | 1988 KB | 152,286, 59,236, 10,804     | [Code](../../../scripts/models/sources/stock-cars.ts) |

Its parts, which the game can move or show one at a time:

- `stock-cars`: `static`, `chequered-flag`, `steering-wheel`, `tyre`, `car-0`, `car-1`, `car-2`, `car-3`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=stock-cars>.

The numbers come from [its definition](../../../src/simulation/content/rides/stock-cars.json).

## More pictures

![Stock Cars in a park](../../../docs/screenshots/stock-cars.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
